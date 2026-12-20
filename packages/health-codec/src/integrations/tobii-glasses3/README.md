# Tobii Pro Glasses3 network API

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../docs/motion/TOBII-GLASSES3.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Glasses3 HTTP/WebSocket g3api**

283 typed native paths and common gaze/pupil/motion/events implemented. Physical/current firmware and media acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Network feed · `glasses3Device`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/motion/TOBII-GLASSES3.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`input` uses `{ source, serial, url }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { glasses3Device } from 'health-codec/local/tobii-glasses3';

const sensor = glasses3Device(input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `glasses3Device` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `close` |

Select the required gaze, pupil or IMU stream. Preserve timestamps and validity metadata alongside each measurement. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Integration ID: `tobii-glasses3`. [Full guide](../../../docs/motion/TOBII-GLASSES3.md). [Machine-readable routes](integration.json).

Owned [types](types.ts), [native signatures](api-types.ts), [protocol metadata](protocol.ts), [wire validation](wire.ts), [native client](client.ts) and [common factory](device.ts). Public `health-codec/local/tobii-glasses3`;native tools use only `.api`.

Browser/worker/Node22 standard WebSocket/fetch;no vendor SDK,Python,FFI or socket backend. Shared callback/JSON mechanisms own bounds and lifecycle. Physical/current firmware,media/recording formats and broader screen-based Tobii SDK remain separate.

<!-- generated driver guide -->

## Tobii Pro Glasses 3

The independent JavaScript client supplies typed native G3API calls and familiar gaze, pupil, motion and event handles. Public import: `health-codec/local/tobii-glasses3`. It works with standard browser/worker WebSocket and fetch APIs, including Node22's built-in implementations. No Tobii SDK, Python, FFI, LSL, Node gateway or third-party socket backend is needed for direct acquisition. Optional server applications reuse [SERVER.md](../../../docs/api/SERVER.md).

<img src="../../../assets/icons/tobii-glasses3.svg" width="28" height="28" alt="Wearable gaze and motion">

This route is **Glasses3's direct network API**. It does not imply support for screen-based Tobii Pro Spectrum/Fusion/Spark or consumer Tobii Stream Engine devices. Those products use different APIs. [Coverage/evidence](../../../evidence/coverage/tobii-glasses3-coverage.json), [all283 native wire signatures](../../../docs/motion/TOBII-GLASSES3-API.md), [owned source folder](README.md).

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

Only selected metrics appear in TypeScript/capabilities. Each getter starts its required native subscription, enables rudimentary emission, receives a reading and acknowledges unsubscription when complete. A stream retains its subscription until returned/disconnected. While active, one nonoverlapping keepalive call renews the device's6-second emission window every5seconds after the preceding successful call. Idle registrations and completed readers have no keepalive timer or background sample drain. Turning off keepalive allows device emission to expire; no global stop command is invented.

## Data, missing values and timing

| Common getter | Native signal | Typed data |
| --- | --- | --- |
|`getGaze()`|`/rudimentary:gaze`|Optional/null2D and3D gaze, left/right gaze origin/direction/pupil fields and native extensions|
|`getPupil()`|Same gaze signal|Separate left/right diameter values;missing versus explicit null retained|
|`getAccelerometer()`|`/rudimentary:imu`|Native XYZ tuple, including null invalid components|
|`getGyroscope()`|Same IMU signal|Native XYZ tuple|
|`getMagnetometer()`|Same IMU signal|Native XYZ tuple|
|`getEvents()`|`/rudimentary:event` and `:sync-port`|Canonical event batch with original tag/object or sync direction/value|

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

The native client types cover **173 properties (51 writable),54 actions and56 signals across30 object templates**. They include recorder/recording metadata, battery/storage/head-unit/scenecamera status, network, calibration, settings, firmware-upgrade and WebRTC control endpoints. Read/write distinction and action argument order are checked. Dynamic UUID/serial path segments cannot inject a second path or operation. Native `get`, `set` and `call` return `{data,raw,text}`; signal callbacks receive `{path,signalId,body,raw,text}`.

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

Browser workers can run the direct client/device factory. Local networking, mixed-content, browser local-network permissions and device HTTP CORS/TLS support remain platform/device behavior. An explicitly supplied `socketFactory` must return a **fresh connecting** standard WebSocket with the exact selected URL; borrowed/open/reused sockets are rejected before closing the owner's connection. `wss` uses HTTPS for descriptions/logs and has no plaintext fallback. Node22 uses its built-in client WebSocket/fetch; the simulator's development-only socket server package is never required by this runtime.

Defaults and upper bounds:

| Resource | Default | Maximum |
| --- | --- | --- |
|Connect/each RPC or HTTP deadline|5seconds|120seconds|
|Socket-close acknowledgment|2seconds|30seconds|
|One message/HTTP body|1MiB|8MiB|
|Pending RPC plus HTTP operations|16|128|
|Exclusive native subscriptions|32|128|
|Socket send backlog plus request|64KiB|1MiB|
|Outstanding async signal callbacks|64|256|
|Aggregate callback retention estimate|8MiB|64MiB|
|Common retained readings|4|64|
|Common buffer estimate|1MiB|64MiB|

JSON parsing additionally bounds32768 values and32 nesting levels, rejects duplicate keys, invalid Unicode and unsafe integer rounding. An integer beyond JavaScript's exact range fails visibly; int64 counters are not silently approximated. The signature snapshot's observed numeric ranges are not treated as universal hardware capabilities. Native failure messages remain on the explicit error's `remote` value; general error text does not echo sensor data.

No request queue or automatic retries are added. An RPC timeout/abort terminally closes the connection so an uncertain native write is not retried. Response IDs are routed independently of order; retired replies/signal IDs are counted and ignored. Subscription acknowledgment installs routing before an immediate signal can arrive. False/failed unsubscription or malformed RPC/signal output closes the client. Per-message limits are checked before parse/callback delivery; asynchronous callback count/retention and common buffer overflow fail visibly instead of silently dropping samples.

Retention uses conservative estimates: native callbacks charge8bytes per source-text code unit plus1024 bytes, and common readings charge8bytes per code unit plus4096. These are bounds on retained application data, not a claim about exact JavaScript-engine/OS WebSocket memory. HTTP bytes are copied into owned bounded storage. Closing cancels keepalive and pending calls and reports socket acknowledgment; `glasses.api.connection().lastCloseResult` captures the final connection close report when held before disconnect. Native-only `client.close()` returns the report directly. `forced:true` means shutdown was not acknowledged by the deadline; a late connecting socket is closed again. Common reader errors/ownership/abort states use the existing callback lifecycle.

## Audit, verification and remaining depth

The primary source is Tobii's [official SDK repository](https://github.com/tobii/tobii-glasses3-sdk/tree/37aa0a8831bd4fcef0980e400bfe4b02424fbe80), especially its [2.2.4 API snapshot](https://github.com/tobii/tobii-glasses3-sdk/blob/37aa0a8831bd4fcef0980e400bfe4b02424fbe80/examples/G3DocumentExtractor/miniweb/htdocs/2.2.4.json), [record parser](https://github.com/tobii/tobii-glasses3-sdk/blob/37aa0a8831bd4fcef0980e400bfe4b02424fbe80/source/ParserHelpers.cs) and [native request implementation](https://github.com/tobii/tobii-glasses3-sdk/blob/37aa0a8831bd4fcef0980e400bfe4b02424fbe80/source/G3ApiBase.cs). The official [Python WebSocket client](https://github.com/tobiipro/g3pylib/blob/1798de90a827401ef3aeacd8476cd9d3524ed076/src/g3pylib/websocket/__init__.py) confirms scalar writes, action argument arrays and null/numeric subscriptions. The independent generator consumes an explicitly supplied source snapshot and emits factual wire signatures plus original JSDoc; it copies no vendor implementation, help prose or observed device IDs. No SDK assets/licenses/binaries are redistributed.

Validation:23 core tests,1 actual Node-native WebSocket/HTTP simulator test,1 authenticated acquisition-worker HTTP test,77 BIDS/MRD regressions,strict positive/negative public compiler cases,and an actual browser module worker using real local WebSockets/HTTP. The keepalive lifecycle is also checked with controlled time. Firmware help retains out-of-range lexical integer limits as exact native bigint through the shared bounded JSON parser; ordinary sensor messages retain strict safe-number validation. Original description text remains available for byte-faithful storage. All sensor/network data is synthetic;physical glasses and firmware acceptance remain untested. [Installed package/import/icon evidence](../../../evidence/coverage/tobii-glasses3-coverage.json).

Remaining work includes physical/current firmware and sustained throughput; calibrated units/frames and trustworthy cross-stream clocks; RTSP/WebRTC media pipelines and scene/eye-video/audio decode; robust large recording/log streaming and SD-card formats; application-specific control/readback workflows and broader screen-based Tobii Pro SDK coverage. The older App-TobiiPro LSL connector's six fields, hard-coded600Hz and direct SDK-system-time stamps are a separate narrow contract and are not used as this route's data model.
