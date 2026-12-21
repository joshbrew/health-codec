# Tobii Pro Glasses 3 network API

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/TOBII-GLASSES3.md) · [API reference and types](#api-reference-and-types)

**Follow gaze, pupil and motion data from the glasses.** Connect to the glasses over the network and choose the measurements you want to receive.

**External resources** · [Glasses 3 SDK](https://github.com/tobii/tobii-glasses3-sdk/tree/37aa0a8831bd4fcef0980e400bfe4b02424fbe80)

<details>
<summary>Supported formats and testing limits</summary>

Glasses 3 HTTP/WebSocket g3api

283 typed native paths and common gaze/pupil/motion/events implemented. Physical/current firmware and media acceptance pending.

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

### Choose a reading · Network feed · `glasses3Device`

#### Setup

[Find the connection settings and examples](../../../docs/motion/TOBII-GLASSES3.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `source`, `serial`, `url`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { glasses3Device } from 'health-codec/local/tobii-glasses3';

export async function runSensor({ input, metric, request }) {
  const sensor = glasses3Device(input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select the required gaze, pupil or IMU stream. Preserve timestamps and validity metadata alongside each measurement.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `close` |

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

[API reference and types for `glasses3Device`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `tobii-glasses3`. [Full guide](../../../docs/motion/TOBII-GLASSES3.md). [Machine-readable routes](integration.json).

Owned [types](types.ts), [native signatures](api-types.ts), [protocol metadata](protocol.ts), [wire validation](wire.ts), [native client](client.ts) and [common factory](device.ts). Public `health-codec/local/tobii-glasses3`;native tools use only `.api`.

Browser/worker/Node22 standard WebSocket/fetch;no vendor SDK,Python,FFI or socket backend. Shared callback/JSON mechanisms own bounds and lifecycle. Physical/current firmware,media/recording formats and broader screen-based Tobii SDK remain separate.

<!-- generated driver guide -->

## Tobii Pro Glasses 3

The independent JavaScript client supplies typed native G3API calls and familiar gaze, pupil, motion and event handles. Public import: `health-codec/local/tobii-glasses3`. It works with standard browser/worker WebSocket and fetch APIs, including Node 22's built-in implementations. No Tobii SDK, Python, FFI, LSL, Node gateway or third-party socket backend is needed for direct acquisition. Optional server applications reuse [SERVER.md](../../../docs/api/SERVER.md).

<img src="../../../assets/icons/tobii-glasses3.svg" width="28" height="28" alt="Wearable gaze and motion">

This route is **Glasses 3's direct network API**. It does not imply support for screen-based Tobii Pro Spectrum/Fusion/Spark or consumer Tobii Stream Engine devices. Those products use different APIs. [Coverage/evidence](../../../evidence/coverage/tobii-glasses3-coverage.json), [all 283 native wire signatures](../../../docs/motion/TOBII-GLASSES3-API.md), [owned source folder](README.md).

## Minimal common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { glasses3Device } from 'health-codec/local/tobii-glasses3';

const glasses = createHealthApi({
  glasses: glasses3Device({
    url: 'ws://selected-recording-unit.local/websocket',
    serial: selectedRecordingUnitSerial,
    source: {
      targetUserId: 'owner',
      connectionId: 'session',
      deviceId: 'selected-unit',
      transport: 'websocket',
    },
    metrics: [
      'gaze',
      'pupil',
      'accelerometer',
      'gyroscope',
      'magnetometer',
      'events',
    ],
  }),
}).device('glasses');
await glasses.start({});
const r = await glasses.getGaze();
if (r.status === 'ok') consume(r.data.gaze, r.raw);
await glasses.disconnect();
```

Device registration is inert. Explicit setup opens one freshly owned `g3api` WebSocket, reads the reported recording-unit serial, firmware and configured gaze frequency, and checks the selected serial before enabling any stream. Supply `expectedFirmware` for an exact optional firmware pin. Serial metadata is a device claim, not authenticated hardware/patient identity. The package performs no mDNS discovery, redirect, reconnect, network reconfiguration, firmware update, calibration or recording start during setup.

Only selected metrics appear in TypeScript/capabilities. Each getter starts its required native subscription, enables rudimentary emission, receives a reading and acknowledges unsubscription when complete. A stream retains its subscription until returned/disconnected. While active, one nonoverlapping keepalive call renews the device's6-second emission window every 5 seconds after the preceding successful call. Idle registrations and completed readers have no keepalive timer or background sample drain. Turning off keepalive allows device emission to expire; no global stop command is invented.

## Data, missing values and timing

| Common getter | Native signal | Typed data |
| --- | --- | --- |
| `getGaze()` | `/rudimentary:gaze` | Optional/null2D and 3D gaze, left/right gaze origin/direction/pupil fields and native extensions |
| `getPupil()` | Same gaze signal | Separate left/right diameter values; missing versus explicit null retained |
| `getAccelerometer()` | `/rudimentary:imu` | Native XYZ tuple, including null invalid components |
| `getGyroscope()` | Same IMU signal | Native XYZ tuple |
| `getMagnetometer()` | Same IMU signal | Native XYZ tuple |
| `getEvents()` | `/rudimentary:event` and `:sync-port` | Canonical event batch with original tag/object or sync direction/value |

Each raw reading has source identity, host sequence, original device-second timestamp, clockId, firmware metadata and the complete native signal. `raw.native.body` is the exact typed native tuple; `raw.native.raw` preserves the parsed envelope/extensions and `raw.native.text` preserves the original message text. Narrowing `raw.kind` narrows the native gaze/IMU/event/sync type. Parsed JSON is immutable and isolated from sender buffer reuse.

Missing/null eye data is never replaced by another eye, zero, an invented confidence score or interpolation. Missing motion fields are skipped for that requested metric; an explicitly null motion vector is delivered as invalid native data. Unknown JSON extensions survive. Getters for gaze/pupil or multiple motion metrics consume successive signals; use the complete raw gaze/IMU object to analyze the related measurements from one acquisition.

This implementation preserves coordinate frames and values without automatic rotation or unit conversion. Common pupil and motion units are explicitly `unknown` at this audited boundary. The vendor SDK documents a firmware-dependent IMU-frame transition around1.29; the receiver does not apply that SDK's transform or silently equate older and newer frames. Do not infer physical units/calibration from a field name. No scene-video, audio, fixation, saccade, blink, ECG or diagnosis getter is manufactured.

Rudimentary times remain device-clock seconds, tagged `native-rudimentary-seconds-no-utc`. The package does not map them to wall time, recordings, NTP or another device, correct drift, estimate transport delay or resample. The queried gaze frequency is a **configured device setting**, not proof of the actual rudimentary signal rate. Repeated/backwards source times remain unchanged; nonfinite timestamps fail rather than becoming UTC or missing samples.

Events use the same authoritative `HealthEventBatch` shape as other integrations: `data.events.data.events` contains clock/code/channel records, `data.events.raw` retains the full originating reading, and `done:false` indicates a live source. Event tags and Unicode/object payloads remain intact. Sync values retain their native direction channel; no edge deduplication, pulse decoding or trigger synchronization is inferred.

## Full native API and current device information

```js
const client = glasses.api.connection().client;
const battery = await client.get('/system/battery.level');
const recordings = await client.describe('/recordings'); // current child IDs/metadata
const snapshot = await client.get('/rudimentary.gaze-sample');
// Native controls are explicit and remain in the host unless separately allowlisted:
const result = await client.call('/rudimentary!send-event', [
  'trial',
  { value: 7 },
]);
```

The native client types cover **173 properties (51 writable), 54 actions and 56 signals across 30 object templates**. They include recorder/recording metadata, battery/storage/head-unit/scenecamera status, network, calibration, settings, firmware-upgrade and WebRTC control endpoints. Read/write distinction and action argument order are checked. Dynamic UUID/serial path segments cannot inject a second path or operation. Native `get`, `set` and `call` return `{data,raw,text}`; signal callbacks receive `{path,signalId,body,raw,text}`.

The independently generated [signature reference](../../../docs/motion/TOBII-GLASSES3-API.md) lists every checked path and positional input/output. Completion/JSDoc expose precise primitives/enums/tuples plus sensor records. Where the source snapshot specifies only `object` or `array`, the deeper contents deliberately remain JSON; no unpublished structure is invented. Metadata lookup preserves Base64 strings/null and count sentinels such as-1 are not normalized away. Known frequency/key lists are typed and checked as numeric/string arrays. Unknown returned enum strings remain visible for firmware extensions.

```js
import { connectGlasses3 } from 'health-codec/local/tobii-glasses3';

const client = await connectGlasses3({ url: selectedUrl }); // explicit native-only connection
const sub = await client.subscribe('/rudimentary:gaze', (signal) =>
  consume(signal.body),
);
await client.call('/rudimentary!keepalive', []); // native-only users own renewal policy
await sub.stop();
const logs = await client.downloadLogs(); // owned Uint8Array;opaque encrypted firmware data
await client.close();
```

Native-only subscriptions do not silently enable streams or start a keepalive timer. There is one subscriber per native path; create an explicit application fan-out if needed. Do not mix native subscriptions/stream controls with an active common reader. `.api` is the sole native-tools property. `describe()` explicitly requests the selected object's HTTP `?help=true` description, including current recording children. No real serial numbers, UUID inventories or firmware help text are embedded in the package. `downloadLogs()` explicitly reads `/logs` as bounded opaque bytes; there is no decryption, extraction, parsing, retention or upload. Large recording/media downloads and SD-card file import require separate workflows.

Native writes/actions have their real device effects only when invoked. The package adds no confirmation UI, automatic retry, commit/readback claim or rollback to them. It never calls recording, calibration, upgrade or network mutations on behalf of a sensor getter. Host applications should expose only their intended control allowlist through the existing authenticated server.

## Resource, transport and cleanup contract

Browser workers can run the direct client/device factory. Local networking, mixed-content, browser local-network permissions and device HTTP CORS/TLS support remain platform/device behavior. An explicitly supplied `socketFactory` must return a **fresh connecting** standard WebSocket with the exact selected URL; borrowed/open/reused sockets are rejected before closing the owner's connection. `wss` uses HTTPS for descriptions/logs and has no plaintext fallback. Node 22 uses its built-in client WebSocket/fetch; the simulator's development-only socket server package is never required by this runtime.

Defaults and upper bounds:

| Resource | Default | Maximum |
| --- | --- | --- |
| Connect/each RPC or HTTP deadline | 5 seconds | 120 seconds |
| Socket-close acknowledgment | 2 seconds | 30 seconds |
| One message/HTTP body | 1 MiB | 8 MiB |
| Pending RPC plus HTTP operations | 16 | 128 |
| Exclusive native subscriptions | 32 | 128 |
| Socket send backlog plus request | 64 KiB | 1 MiB |
| Outstanding async signal callbacks | 64 | 256 |
| Aggregate callback retention estimate | 8 MiB | 64 MiB |
| Common retained readings | 4 | 64 |
| Common buffer estimate | 1 MiB | 64 MiB |

JSON parsing additionally bounds32768 values and 32 nesting levels, rejects duplicate keys, invalid Unicode and unsafe integer rounding. An integer beyond JavaScript's exact range fails visibly; int64 counters are not silently approximated. The signature snapshot's observed numeric ranges are not treated as universal hardware capabilities. Native failure messages remain on the explicit error's `remote` value; general error text does not echo sensor data.

No request queue or automatic retries are added. An RPC timeout/abort terminally closes the connection so an uncertain native write is not retried. Response IDs are routed independently of order; retired replies/signal IDs are counted and ignored. Subscription acknowledgment installs routing before an immediate signal can arrive. False/failed unsubscription or malformed RPC/signal output closes the client. Per-message limits are checked before parse/callback delivery; asynchronous callback count/retention and common buffer overflow fail visibly instead of silently dropping samples.

Retention uses conservative estimates: native callbacks charge8 bytes per source-text code unit plus 1024 bytes, and common readings charge8 bytes per code unit plus 4096. These are bounds on retained application data, not a claim about exact JavaScript-engine/OS WebSocket memory. HTTP bytes are copied into owned bounded storage. Closing cancels keepalive and pending calls and reports socket acknowledgment; `glasses.api.connection().lastCloseResult` captures the final connection close report when held before disconnect. Native-only `client.close()` returns the report directly. `forced:true` means shutdown was not acknowledged by the deadline; a late connecting socket is closed again. Common reader errors/ownership/abort states use the existing callback lifecycle.

## Audit, verification and remaining depth

The primary source is Tobii's [official SDK repository](https://github.com/tobii/tobii-glasses3-sdk/tree/37aa0a8831bd4fcef0980e400bfe4b02424fbe80), especially its [2.2.4 API snapshot](https://github.com/tobii/tobii-glasses3-sdk/blob/37aa0a8831bd4fcef0980e400bfe4b02424fbe80/examples/G3DocumentExtractor/miniweb/htdocs/2.2.4.json), [record parser](https://github.com/tobii/tobii-glasses3-sdk/blob/37aa0a8831bd4fcef0980e400bfe4b02424fbe80/source/ParserHelpers.cs) and [native request implementation](https://github.com/tobii/tobii-glasses3-sdk/blob/37aa0a8831bd4fcef0980e400bfe4b02424fbe80/source/G3ApiBase.cs). The official [Python WebSocket client](https://github.com/tobiipro/g3pylib/blob/1798de90a827401ef3aeacd8476cd9d3524ed076/src/g3pylib/websocket/__init__.py) confirms scalar writes, action argument arrays and null/numeric subscriptions. The independent generator consumes an explicitly supplied source snapshot and emits factual wire signatures plus original JSDoc; it copies no vendor implementation, help prose or observed device IDs. No SDK assets/licenses/binaries are redistributed.

Validation:23 core tests, 1 actual Node-native WebSocket/HTTP simulator test, 1 authenticated acquisition-worker HTTP test, 77 BIDS/MRD regressions, strict positive/negative public compiler cases, and an actual browser module worker using real local WebSockets/HTTP. The keepalive lifecycle is also checked with controlled time. Firmware help retains out-of-range lexical integer limits as exact native bigint through the shared bounded JSON parser; ordinary sensor messages retain strict safe-number validation. Original description text remains available for byte-faithful storage. All sensor/network data is synthetic; physical glasses and firmware acceptance remain untested. [Installed package/import/icon evidence](../../../evidence/coverage/tobii-glasses3-coverage.json).

Remaining work includes physical/current firmware and sustained throughput; calibrated units/frames and trustworthy cross-stream clocks; RTSP/WebRTC media pipelines and scene/eye-video/audio decode; robust large recording/log streaming and SD-card formats; application-specific control/readback workflows and broader screen-based Tobii Pro SDK coverage. The older App-TobiiPro LSL connector's six fields, hard-coded600 Hz and direct SDK-system-time stamps are a separate narrow contract and are not used as this route's data model.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Network feed · Core · glasses3Device

`health-codec/local/tobii-glasses3` · [Type declarations](../../../dist/local/tobii-glasses3.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `glasses3Device(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `start`, `stop`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof glasses3Device>[0];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof glasses3Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
