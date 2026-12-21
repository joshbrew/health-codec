# Movesense

<!-- generated overview -->

[All drivers](../README.md) / [Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Detailed guide](../../../docs/sensors/MOVESENSE.md) · [API reference and types](#api-reference-and-types)

**Collect live measurements or open a saved sensor recording.** Use a compatible Bluetooth sensor for live data or provide a supported recording for replay.

**External resources** · [Movesense GATT guide](https://www.movesense.com/docs/esw/gatt_sensordata_protocol/)

<details>
<summary>Supported formats and testing limits</summary>

GSPv1 BLE plus SBEM/explicit Heatshrink recordings

Independent native controls/download and vendor corpus/worker checks. Physical firmware and MDS acceptance pending.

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

### Choose a reading · Bluetooth session · `movesenseDevice`

#### Setup

[Find the connection settings and examples](../../../docs/sensors/MOVESENSE.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `setup` | The Bluetooth device or adapter selected for this connection. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { movesenseDevice } from 'health-codec/local/movesense';

export async function runSensor({ mapping, setup, metric, request }) {
  const sensor = movesenseDevice(mapping);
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

Select a GSP resource or SBEM recording and use its descriptor to interpret ECG or motion samples. Live notifications and stored records can use different framing.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `stats`, `subscribe`, `get`, `getRaw`, `fetchLog`, `clearLogbook`, `setLoggerConfig`, `setLoggerState`, `setUtcTime`, `setSystemMode`, `close` |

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

[API reference and types for `movesenseDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `movesense`. [Full guide](../../../docs/sensors/MOVESENSE.md). [Machine-readable routes](integration.json).

- bluetooth: GSPv1 acquisition/native controls and bounded raw downloads; independent typed SBEM file/explicit Heatshrink readers; physical/MDS acceptance pending. Sources: [protocol.ts](protocol.ts), [client.ts](client.ts), [bluetooth.ts](bluetooth.ts), [device.ts](device.ts), [models.ts](models.ts). Imports: `health-codec/local/movesense`, `health-codec/local/capacitor`.

- file: Independent demand-driven SBEM0103/0112 descriptor/data reader and explicitly parameterized bounded Heatshrink decoder; public vendor corpus/worker validated, physical firmware parameters unverified. Sources: [log.ts](log.ts), [heatshrink.ts](heatshrink.ts). Import: `health-codec/local/movesense`. Native path/value/array markers are retained; no modifier text is executed.

Common typed handle: [movesenseDevice](device.ts) from `health-codec/local/movesense`; full native tools use only `.api`.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.

<!-- generated driver guide -->

## Movesense: ECG, motion and local logs

`health-codec/local/movesense` implements **GATT SensorData Protocol v1 (GSP)** with a dependency-free coordinator, browser/structural Capacitor transport, typed numeric GET decoders, sensor frame decoders, native controls and bounded SBEM downloads. Independent native-file and explicitly parameterized Heatshrink readers consume the downloaded bytes without MDS. Imports/factories are inert. No cloud account, native MDS runtime, vendor binary, firmware flashing or simulator is needed by this route.

The [official GSP specification](https://www.movesense.com/docs/esw/gatt_sensordata_protocol/) and device sample README identify default device-library firmware >=2.3.0 and MD firmware >=1.0 as GSP routes. Actual product/firmware capability must be checked. Older `gatt_sensordata_app` HELLO responses, Whiteboard/MDS-only firmware and unrelated custom ECG GATT services are not silently treated as GSPv1. A successful connection must return protocol1 and the **exact expected serial**.

## Common workflow

```js
import { createHealthApi } from 'health-codec/api';
import {
  movesenseDevice,
  movesenseStreams,
  openMovesenseBle,
} from 'health-codec/local/movesense';

// Run in a user gesture. The chosen device must be disconnected/unowned.
const device = await navigator.bluetooth.requestDevice({
  filters: [{ namePrefix: 'Movesense' }],
  optionalServices: ['34802252-7185-4d5d-b431-630e7050e8f0'],
});
const chest = createHealthApi({
  chest: movesenseDevice(
    {
      ecg: movesenseStreams.ecg(125, { samples: 16 }),
      accelerometer: movesenseStreams.motion('accelerometer', 104, {
        samples: 8,
      }),
    },
    {
      source: {
        targetUserId,
        connectionId,
        deviceId: device.id,
        transport: 'web-bluetooth',
      },
      expectedSerial,
      openLink: (signal, packet, fail) =>
        openMovesenseBle({ device, signal }, packet, fail),
    },
  ),
}).device('chest');

await chest.start({}); // connect, enable notifications, verify HELLO; no sensor subscription yet
try {
  const result = await chest.getEcg(); // subscribe, consume one complete frame, unsubscribe
  if (result.status === 'ok') consume(result.data.ecg, result.raw);
} finally {
  await chest.disconnect();
}
```

The example's **16 ECG / 8 motion samples are explicit layout choices**, not universal product constants. Use the actual firmware's generated SBEM contract and capabilities; `api.connection().get(movesenseResources.ecgInfo)` returns its advertised array size, rates and filters when that GET layout is supported. Compare those values before acquisition. No sample rate, connected sensor, array length or physical unit is inferred from the advertising name. The device's native status rejects unsupported resources/rates. Device documentation advises avoiding ECG BLE rates above256 Hz because the small native FIFO can overflow; this API retains rate access but does not promise sustained delivery. [Sensor API reference](https://www.movesense.com/docs/esw/api_reference/).

Literal mapping keys expose corresponding getters with exact native hints. ECG `counts` produces `Int32Array Samples`; `unit:'mV'` selects the native `/mV` resource and produces `Float32Array Samples`. Motion kinds infer the relevant `ArrayAcc`/`ArrayGyro`/`ArrayMagn` fields. `getTemperature()` or `getHeartRate()` appears only when explicitly mapped. Every successful result retains `raw.native`, the complete unedited binary payload, original notifications, reference, source, receipt time and clock/loss notes.

Common getters consume successive intervals, not synchronized multisensor snapshots. Each getter/stream starts its chosen subscription; completion, break or return unsubscribes it while retaining the link. `chest.api.lastStopResult` contains the native unsubscribe status/raw response. For simultaneous independent streams, use `api.connection().subscribe(stream)` on an explicitly owned low-level connection with its `onReading` callback; do not mix that with an active common consumer. There is no background drain/poll or automatic recording/upload.

## Browser, mobile, workers and hosts

`openMovesenseBle` uses the existing structural `DeviceHandle`/`DeviceBluetooth` interface. Browser access needs a secure context, supported Web Bluetooth and user activation for the chooser. Supply the exact selected device or let the adapter show its chooser. It never selects the first scanned device or matches a serial suffix. An already-connected or leased GATT device is rejected before it can disturb another owner.

For Capacitor, inject the existing Bluetooth adapter:

```js
import { BleClient } from '@capacitor-community/bluetooth-le';
import { createCapacitorBluetooth } from 'health-codec/local/capacitor';

const bluetooth = createCapacitorBluetooth(BleClient);
await bluetooth.initialize();
// Use in the same openLink callback:
const openLink = (signal, packet, fail) =>
  openMovesenseBle({ bluetooth, signal }, packet, fail);
```

BLE service `34802252-7185-4d5d-b431-630e7050e8f0` contains write `34800001-…` and notify `34800002-…`. Commands use write-with-response. Default **20-byte ATT value limit** fits a baseline MTU23 connection; larger paths/logger configurations must fit a verified negotiated MTU. The optional `maxWriteBytes` is ATT MTU minus3, bounded 20..512. Native `bluetooth.getMtu(deviceId)` may provide the negotiated value; Web Bluetooth does not offer a general negotiated-MTU getter. Do not raise it from an assumed device capability alone. Commands are never split into an invented protocol. Capacitor initialization/permissions and platform pairing remain app responsibilities. [Capacitor guide](../../../docs/sensors/CAPACITOR-BLE.md).

Web Bluetooth itself is generally a main-thread API. The GSP coordinator/decoders have no DOM imports; a host can run them with a notification-preserving native GATT adapter in a Node worker, or send owned payloads to a decoding worker. `MovesenseStream.decode` may return a promise, permitting the host's bounded worker decoder. Do not transfer/detach a retained `reading.payload`/native buffer; transfer a copy or the new buffers from `movesenseReadingToSignalBlock`. The actual-worker test runs synthetic acquisition, decode and filtering together. It does not prove worker availability for browser Bluetooth or a physical Android radio.

For HTTP/socket applications, pin `source`, `expectedSerial` and `openLink` in a principal-scoped `movesenseDevice` factory. Then `start({})` needs no client function or device secret. A request cannot override the host link factory or conflicting identity. The host still authorizes that user's device and raw sensor scope. Existing [server](../../../docs/api/SERVER.md)/[gateway](../../../docs/api/BRIDGES.md) infrastructure carries typed sensor values; SDK/link objects stay on the host. Explicitly expose only the native commands your application permits. No additional server or application-side Google sharing is activated here.

## Stream shapes and clock handling

| Stream factory | Native generated SBEM shape | Unit/layout |
| --- | --- | --- |
| `ecg(rate,{samples,unit:'counts'})` | `{Timestamp,Samples:Int32Array}` | uint32 relative-ms timestamp, then signed 32 counts; no ADC scaling guessed |
| `ecg(rate,{samples,unit:'mV'})` | `{Timestamp,Samples:Float32Array}` | native millivolt resource; no count conversion added |
| `motion(kind,rate,{samples})` | `{Timestamp,ArrayAcc?,ArrayGyro?,ArrayMagn?}`; each present row is `{x,y,z}` | Acc m/s²; Gyro deg/s; Magn microtesla; grouped arrays, not sample-interleaved sensor groups |
| `heartRate({rrCount})` | `{average,rrData:Uint16Array}` | native average bpm; zero remains vendor-invalid; RR milliseconds, no HRV statistic inferred |
| `temperature()` | `{Measurement,Timestamp}` | float32 kelvin then uint32 relative-ms; generated order differs from YAML property order |
| `movesenseStream({path,frameBytes,decode,signal?})` | Concrete custom decoder's exact type | Explicit firmware extension, with optional owned dense conversion |

Motion kinds are `accelerometer`, `gyroscope`, `magnetometer`, `imu6` (Acc+Gyro), `imu6m` (Acc+Magn) and `imu9` (all 3). Rates are positive integer resource paths, with support determined by the chosen firmware. No hidden filter/config write is used to obtain a requested rate. Conflicting simultaneous acquisition settings remain device constraints.

The HR `rrCount` is an exact frame contract. Native RR arrays can vary; a fixed-count contract must not be presented as a universal parser for every burst. If firmware emits variable-sized GSP frames, provide its verified framing adapter or use the existing standard [heart-rate BLE route](../../../docs/sensors/STANDARD-BLE.md) when that firmware exposes it. This implementation rejects incompatible lengths instead of swallowing bytes. It does not implement every third-party Movesense custom GATT firmware.

Live GSP data is generated SBEM value content, **not a complete SBEM file** and not the GET object's array-count encoding. Required `frameBytes` permits deterministic assembly across DATA and DATA_PART2 for each subscription reference. At most 2 notification parts are accepted, matching this GSPv1 contract. Orphan/oversized/replaced/missing continuations fail closed. No padding removal, frame-length guess, checksum invention or silent resynchronization is performed.

GSP notifications have **no sample sequence/checksum**. Complete notification/frame loss can be invisible; `raw.sequence` counts received frames and cannot prove loss-free acquisition. `receivedTimeMs` is host receipt of the final part. Native uint32 relative timestamps are not automatically unwrapped across reset/wrap, aligned across devices or converted to UTC. The separate Time/Detailed mapping is retained as evidence, not used to overwrite timestamps.

`movesenseReadingToSignalBlock(reading,stream)` copies ECG/motion values into owned Float64 buffers, keeping the native payload/arrays intact. Its clock ID explicitly names device-relative milliseconds and its sample rate is the declared resource rate. The caller must inspect timestamp continuity/wrap/reset and manage filter state accordingly. It creates no interpolated gap samples. Irregular HR/temperature data has no fabricated dense sample rate. Existing browser/Node processing workers and filters can consume the resulting block.

## Native GETs, models and diagnostics

`api.connection().get(resource)` returns `{reference,status,data,payload,raw}`. Typed built-ins cover:

- ECG capabilities/rates/array size/available filters.
- Accelerometer, gyroscope, magnetometer and IMU capabilities plus native current configs.
- Heart-rate/temperature limits and accuracy.
- DataLogger state, exact signed 64 UTC microseconds and Time/Detailed clock metadata.
- Logbook directory entries with exact unsigned 64 `Size`.

`helloResponse` retains the original HELLO packet beside parsed `hello`; its status 200 is synthetic because this exceptional wire reply has no status word. A subscription retains its full initial command ACK as `subscription.response`, and unsubscribe returns its own full reply. Error replies keep native status and bytes; payloads are not included in automatic console logs.

`getRaw(path)` retains status and original bytes for diagnostics or a firmware-specific resource without claiming a schema. Typed `get` rejects non-2xx with `MovesenseError.status` and its original error response `packet`. GET response encoding follows resource YAML property order, little-endian numeric types and uint8 array lengths. `movesenseResource(path,schema)` uses a small object tree of numeric primitives, ordered fields and arrays; int64/uint64 return **bigint**, including beyond Number's safe range. Unknown string/nullable/optional encodings are not guessed. For example, ECG Config permits null filters and is intentionally not assigned a speculative numeric GET decoder. Incompatible optional-field versions should use `getRaw` plus an audited decoder.

```js
import {
  movesenseResources,
  movesenseResource,
} from 'health-codec/local/movesense';

const native = chest.api.connection();
const info = await native.get(movesenseResources.ecgInfo);
const exactTime = await native.get(movesenseResources.utcTime); // data: bigint
const custom = await native.get(
  movesenseResource('/Custom/Counter', 'u64'),
);
```

The export also provides **122 expected DTOs**, `MovesenseExpectedRequests` and `MovesenseExpectedResponses` for **180 published method/path operations** across 31 official API files, with field/operation JSDoc and no unresolved model references. These cover the broader native resource specifications, including low-level config/diagnostic/comm/logbook/peripheral operations. They do **not** turn every Whiteboard/MDS operation into a supported GSP command. Expected64-bit fields use bigint; a future MDS JSON bridge needs an explicit lossless JSON boundary rather than ordinary JSON parsing that rounds those words. Native unsupported statuses, unknown raw bytes and access/firmware restrictions remain visible.

## Explicit controls and log download

| Native method | GSP command | Behavior |
| --- | --- | --- |
| Setup HELLO | 0 | Verify protocol and serial; retain product/DFU/app/version/extra strings |
| `subscribe(stream)` | 1 | Up to 4 explicit subscriptions; no implicit recording |
| `subscription.unsubscribe()` | 2 | Reuse that subscription reference; retain native status/raw ACK |
| `fetchLog(id,{maxBytes?,timeoutMs?,expectedBytes?})` | 3 | Exclusive offset-checked raw download, preserving original packets |
| `get` / `getRaw` | 4 | One explicit read; no polling, pagination or method substitution |
| `clearLogbook()` | 5 | Explicit destructive whole-logbook action; never automatic |
| `setLoggerConfig(paths)` | 6 | NUL-terminated resource paths in one ATT command; does not start logging |
| `setSystemMode(mode)` | 7 | Explicit firmware-defined mode action; not automatic setup/recovery |
| `setUtcTime(bigint)` | 8 | Exact unsigned 64 microseconds, no automatic clock update |
| `setLoggerState(2|3)` | 9 | Explicit ready/recording state; disconnect does not stop independent recording |

`fetchLog` requires no live subscriptions/control request. File offsets start at 0 and must be contiguous. Optional `expectedBytes` (bigint from the directory) verifies final size. Duplicate data, gaps, native error sentinel `0xFFFFFFFF`, byte/packet limits or missing end marker fail; no timeout is treated as successful completion. Repeated identical empty end markers are tolerated. A successful result is `{logId,bytes,packets,complete:true}`: transport completion/offset checks, **not a checksum or clinical validity guarantee**.

The SBEM bytes may be compressed and non-Flash variants may omit descriptors. They are retained unchanged. The file reader below accepts supported native logs and separately supplied matching descriptors. The GSP route does not call the native MDS Logbook proxy, exhaust directory pagination or obtain missing descriptors by guessing a GET byte-stream continuation contract. Downloads are not persisted unless the host explicitly stores them. Offset 32 transport and configured byte limits remain separate from directory Size64.

## Stored SBEM and compressed logs

`readMovesenseLog(bytes, options)` reads **SBEM0103 and SBEM0112** without a vendor runtime. It is a synchronous generator: each `next()` decodes only the next native chunk, and no complete decoded recording or background queue is retained. Full transport completion must already be established by `fetchLog`; a saved file's acquisition/source identity remains the host's responsibility. The [current official tools](https://bitbucket.org/movesense/sbem-tools/src/0dad8d899debeabff7ebeac88ee47ebefacda6a9/) distinguish self-describing Flash files from HR2/HR+/MD files that need a separate descriptor file.

```js
import { readMovesenseLog } from 'health-codec/local/movesense';

const download = await chest.api
  .connection()
  .fetchLog(logId, { expectedBytes: size64 });
for (const entry of readMovesenseLog(download.bytes, {
  // descriptors: exactDescriptorFileBytes, // when absent from this file
})) {
  if (entry.kind !== 'data') continue;
  if (entry.data.status !== 'decoded') {
    saveUninterpreted(entry); // unknown descriptor or unsupported primitive format
    continue;
  }
  consume(entry.data.fields, entry.raw);
}
```

Each entry follows the existing `data/raw` convention. Descriptor entries contain frozen `{id,text,path?,format?,modifier?,nullValue?,children?}` metadata. Data entries contain `{id,status,fields}`. Fields preserve descriptor identity and **exact native path**, serialized order, repeated IDs, payload byte offsets, zero-width array begin/end markers, `rawValue`, interpreted `value` and `validity`. `raw` retains owned copies of the original chunk header/payload, its offset in the uncompressed file, file version and data-versus-descriptor origin. Native path strings never become executable code or object property assignments. These are native file records; they are not a second HealthEvent schema. Do not label a log as an interpreted metric until your projection checks its descriptors and source.

The reader supports little-endian bool, signed/unsigned 8/16/32/64-bit integers, float32/64 and terminal NUL-terminated UTF-8 leaves. All 64-bit integers remain bigint. Nested groups, repeated fields and array markers preserve variable RR counts and generated motion/ECG layouts; no universal fixed array size is assumed for file records. Unknown IDs or unknown primitive formats produce explicit raw-only results. Unknown descriptor grammar, truncated/oversized payloads, invalid boolean/UTF-8 values, conflicting descriptor redefinitions, group cycles and unbalanced markers throw. Identical repeated descriptors are permitted. String leaves inside an ambiguous group, differential primitives, custom enum/bin/time formats and arbitrary descriptor extensions remain unsupported.

`<FRM>...nillable=...` is checked against the stored primitive before scaling, including float32-rounded sentinels. Native null returns `value:null` and `validity:'native-null'`; NaN/Infinity remain visible with `nonfinite`. `<MOD>` decode expressions support identity or one numeric `x + - * / constant` operation; the encoder expression after the first comma is retained without execution. For example, native int16 ECG `x*0.001,...` retains integer counts in `rawValue` and reports the decoded value in `value`. Unsupported expressions retain raw values and report `unsupported-conversion` with no interpreted value. Scaling 64-bit integers through an imprecise Number is not performed. No modifier is evaluated with `eval` or a generated function. The public reference converter evaluates modifier text; use it for the **pinned trusted vendor fixtures only** during development.

Limits are combined 16 MiB input (maximum 256 MiB), 1 MiB per chunk (maximum 16 MiB), 1,000,000 chunks, 4096 unique descriptors, 2 MiB unique descriptor payloads, 4096 expanded fields and group depth 32 by default. Overrides are explicitly bounded in `MovesenseLogOptions`. The compiled group cache retains at most `maxFields` descriptor references across groups. Memory includes caller-owned input, one owned yielded chunk, descriptor text/group tables and bounded expanded fields; retaining yielded entries is the caller's policy. Input is borrowed and must stay unchanged until iteration ends. Output byte arrays are copied even for Node Buffer inputs. Abort is checked between chunks/group nodes/fields. Early iterator return releases parser state but does not certify the unread file tail. No checksum, loss-free collection, clock continuity or clinical validity is inferred.

For a **verified Heatshrink bitstream**, decode first with the actual firmware parameters:

```js
import {
  decodeMovesenseHeatshrink,
  readMovesenseLog,
} from 'health-codec/local/movesense';

const uncompressed = decodeMovesenseHeatshrink(download.bytes, {
  windowBits: firmwareContract.windowBits,
  lookaheadBits: firmwareContract.lookaheadBits,
  maxOutputBytes: 16 * 1024 ** 2,
  // expectedOutputBytes: independentlyKnownUncompressedSize,
});
for (const entry of readMovesenseLog(uncompressed, { descriptors }))
  consume(entry);
```

The [native log API](https://bitbucket.org/movesense/movesense-device-lib/src/87254d2a34b9e3569817e9218fb1a059c9c7b3e2/MovesenseCoreLib/resources/movesense-api/mem/logbook.yaml) permits uncompressed or Heatshrink bytes but does not establish universal compression parameters. Window 4..15 and lookahead 3..window-1 are required; no parameters/container bytes are detected, tried or stripped automatically. This independent decoder follows [Heatshrink](https://github.com/atomicobject/heatshrink/tree/7d419e1fa4830d0b919b9b6a91fe2fb786cf3280) MSB-first literals/backreferences, initialized history and overlapping copies. A mandatory decompressed bound prevents an uncontrolled expansion; allocation grows with output, with transient old/new buffers during growth/final copying. The original compressed bytes remain unchanged. Returned output must begin with supported SBEM magic; descriptor/record validation still requires the file reader. Compressed transport Size64 is **not** the uncompressed size. Heatshrink has no checksum/end marker: trailing zero bit padding is accepted, and truncation exactly on a valid token boundary may be undetectable without a separately known output length. Encrypted/custom containers and firmware-specific compression settings require their verified host adapter.

Both tools are browser-safe and inert on import. Run large-file iteration/decompression inside a host worker, copying or transferring an explicitly owned input buffer; the actual worker check exercises both public functions without native dependencies. A synchronous generator permits bounded per-record work but does not make an entire unbounded `for` loop nonblocking. An application that needs progressive UI updates should batch worker output and wait for consumer credit. No worker, file persistence or native runtime is started automatically.

The optional native **MDS/Whiteboard transport**, its ByteStream continuation, platform ABI and descriptor-fetch workflow remain a separate unimplemented route. `readMovesenseLog` consumes saved/fetched bytes; it does not imply that every device can supply its descriptors over GSP or that unsupported custom GATT firmware is now covered.

## Lifecycle, memory and failure limits

One command may be outstanding; another gets `busy` rather than joining a queue. References are nonzero and **never reused within a connection** except for that stream's unsubscribe, preventing a late response being attached to a new operation. The finite budget is 255 allocated references (HELLO uses 1); continuous subscriptions do not allocate per sample. After exhaustion, disconnect and explicitly create a fresh session. No hidden reconnect or automatic retry can duplicate a mutating command.

Defaults: whole command/setup/decoder/callback deadline10s, partial-frame deadline2s, at most 4 pending readings/1 MiB retained raw budget, notification maximum 512 bytes. Each of at most 4 partial frames is separately bounded 64 KiB. Buffer limits include in-flight callbacks/early unacknowledged readings; overflow visibly closes instead of dropping old data. Slow callbacks must not hold producer acknowledgment indefinitely. Stats contain counts only. No timers or round-trip requests are added per sample; deadlines operate on commands, fragmented frames or in-flight blocks. Worker decoding is serialized so it cannot create an unbounded task queue.

The byte budget counts retained wire payloads/packets plus fixed envelope overhead. Decoded typed arrays/vector objects add memory, and a host-supplied custom decoder owns its own allocation policy; the reading-count limit still applies. This is not a claim that arbitrary custom output consumes only its wire size.

Log defaults: maximum 16 MiB file content, total60s deadline, at most 65,536 retained packets; bounded overrides permit up to 256 MiB/300s subject to the packet bound. Retaining raw packets, chunk buffers and the returned file can require roughly 3x file size plus packet/object overhead; this is a bounded download, not a constant-memory disk sink. Choose smaller budgets for a phone. No partial success/resume claim is made when a transfer is interrupted.

Normal low-level `close()` attempts unsubscribe (at most 2s each), then notification/link release (at most 2s), returning `{forced,unsubscribed,linkClosed}`. Abort/interrupted commands/downloads use forced disconnect and fence late work. Common getters retain unsubscribe evidence in `api.lastStopResult`; common disconnect/cancellation can take the forced path. Capture `const native=chest.api.connection()` before disconnect to inspect its `lastCloseReport` afterward. That common wrapper's `close()` returns void; low-level `connectMovesense().close()` returns the report directly. Transport cleanup does not certify that independent offline DataLogger recording has stopped. Uncertain native GATT cleanup is quarantined; disposed link objects are never reused. A native call that ignores cancellation may require host worker/process termination.

## Validation and reference audit

39 focused tests pass, including the original 23 acquisition checks and 16 native-file/compression checks: 15 independent official-YAML-driven GET vectors, native sensor layouts, exact64-bit values, HELLO/identity, interleaved/early fragments, busy/status/error handling, raw log offsets/size/error/end markers, command bytes, capacity/deadlines/cancellation, ownership, late decoder fencing, common cleanup, structural browser GATT, the actual existing Capacitor adapter with a synthetic plugin, and an actual Node acquisition/DSP worker. Strict public model/consumer types pass. The full main suite was not rerun.

The independent full-corpus audit compares every interpreted value against the pinned official converter: **48,227 records and 1,513,399 values across six public vendor test files match**. Preserved 64-bit values are compared with the reference JSON only when exactly representable; separate synthetic extrema tests cover full signed/unsigned 64-bit precision. Four independently C-encoded Heatshrink vectors cover windows 4/8/11/15 and lookaheads 3/4/4/14, initialized/overlapping history, repeated patterns and literals. The actual worker test transfers explicitly owned input buffers, decodes compression and real public log fragments, and returns exact bigint time/null amplitude evidence. Public vendor test files do not establish physical health-codec device or native compression-setting acceptance.

Fresh offline archives pass 145 public imports, including log decoding/compression and canonical wire roundtrips, with no optional backends installed. The existing 11 HTTP host proofs pass. All six package archives exclude vendor runtimes/binaries/caches; credential and 80 icon hash checks pass. [Fixture provenance and license](../../../tests/fixtures/movesense-logs.NOTICE.md) identifies the public test fragments.

Research references: official [device library](https://bitbucket.org/movesense/movesense-device-lib/src/87254d2a34b9e3569817e9218fb1a059c9c7b3e2/) commit `87254d2a34b9e3569817e9218fb1a059c9c7b3e2` (2.3.2) and [Python tool](https://bitbucket.org/movesense/python-datalogger-tool/src/9bd91c119dd5adcee2bd5064b9aec9b6d646c247/) commit `9bd91c119dd5adcee2bd5064b9aec9b6d646c247`. The official SBEM generator was actually executed against its resource YAML/generated headers; resulting serializer field order was inspected for ECG/counts/mV, all motion groups, HR and temperature. Generated vendor C++/native SDK binaries remain temporary research material; the independent JS implementation imports none of them. Reproducible test-only GET fixture generation is in `tests/generate-movesense-fixtures.py` and requires a separately obtained reference/PyYAML.

No physical Movesense/MD/Flash device, real browser/phone radio, sustained rate/FIFO/battery behavior, MDS native ABI, native production logs or vendor firmware acceptance was tested. Complete frame loss and source clock quality remain limitations of the native evidence. [Machine coverage](../../../evidence/coverage/movesense-coverage.json), [integration folder](README.md), [mobile architecture](https://www.movesense.com/docs/mobile/mobile_sw_overview/).

Development regeneration uses `scripts/audit-movesense-reference.py <pinned-reference> <temporary-output>` (optional `--run-sbem-generator`), then `node scripts/generate-movesense-models.mjs <temporary-output>/api-audit.json [report.json]`. PyYAML/SDK references are development-only and are not installed by health-codec. The scripts require the audited source commit so provenance cannot silently describe a different firmware generation.

Native-log fixture regeneration uses `scripts/generate-movesense-log-fixtures.py <pinned-sbem-tools> <trusted-reference-jsonl-dir> <output.json>` with a separately installed `heatshrink2==0.15.0`. The vendor converter must generate `movesense-expected-<filename>.jsonl` for its own six test files; pass `test2_desc.bin` only with `test2_data.bin`. Compare the complete results using `node scripts/audit-movesense-logs.mjs <pinned-sbem-tools> <trusted-reference-jsonl-dir> [report.json]`. These are development tools; they install nothing and no Python/encoder dependency is shipped. SBEM0112 has the public corpus evidence; 0103 framing has synthetic/header coverage.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Bluetooth session · Core · movesenseDevice

`health-codec/local/movesense` · [Type declarations](../../../dist/local/movesense.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `movesenseDevice(mapping)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `stats`, `subscribe`, `get`, `getRaw`, `fetchLog`, `clearLogbook`, `setLoggerConfig`, `setLoggerState`, `setUtcTime`, `setSystemMode`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Selection = Parameters<typeof movesenseDevice>[0];
type Definition = ReturnType<typeof movesenseDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof movesenseDevice>[0];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof movesenseDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Bluetooth and sensor boards](../README.md#bluetooth-and-sensor-boards) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
