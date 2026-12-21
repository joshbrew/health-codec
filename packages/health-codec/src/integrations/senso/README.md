# Senso DK3 and Data Provider source protocols

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/SENSO.md) · [API reference and types](#api-reference-and-types)

**Collect glove motion and device events.** Select the network protocol and port that match the installed Senso driver.

**External resources** · [Senso SDK](https://files.senso.me/cpp/)

<details>
<summary>Supported formats and testing limits</summary>

Selected older-driver TCP/DK3 UDP and optional server

Synthetic driver, common/callback/finite-command and offline proof. Direct BLE and DK3 output timing contracts remain gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read events once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Events · Host session · `sensoDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/haptics/SENSO.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `protocol`, `remote`, `selection`, `source`, `transport`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { sensoDevice } from 'health-codec-node/senso/device';

export async function runSensor({ options }) {
  const sensor = sensoDevice(options);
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

**What you should see** · The console shows the reading under `events`. Look for `sequence`, `receivedTimeMs`, `decodedMonotonicNs`. The connection closes after the read.

To try activity, change `device.getEvents()` to `device.getActivity()` in the task. Look under `result.data.activity`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `sequence`, `receivedTimeMs`, `decodedMonotonicNs`, `scope`, `frame` |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `data`, `src`, `type`, `name`, `fullname` |
| Profile or device status | `device.getProfile()` | — | `result.data.profile` | See format below |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `currentNative`, `inspect`, `stats` |
| `device.api.connection()` | `read`, `sendQuery`, `vibrate`, `stopVibration`, `inspect`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.sequence, data?.receivedTimeMs);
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

#### Device commands

Request `status` through the shared command API.

~~~js
const response = await device.command('status');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `sensoDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Setup,packet fields,commands,budgets and remaining stages](../../../docs/haptics/SENSO.md).

integration.json owns codec/native-access pointers. source.json pins DK3 documentation/samples and earlier vendor protocols. types.ts describes expected I/O;reader.ts uses the shared strict bounded JSON parser;framer.ts handles LF-delimited TCP with geometric storage;writer.ts encodes native commands. options.ts/error.ts own one private validation/error implementation.

Stages1–4/4 are implemented:health-codec/local/senso owns the pure protocol toolbox;health-codec-node/senso selects fixed-worker TCP/UDP acquisition and opt-in finite older-driver controls;health-codec-node/senso/device owns the canonical common definition. native-source.json,device-source.json and output-source.json point to native ownership,generic getters/streams/callbacks/caches/status,and worker-owned finite limits/stop ordering respectively. The core imports no transport/backend. server-source.json points to the authenticated registry/final ownership review;BLE raw decoding and DK3 finite stop/timing remain source gaps. See the guide before interpreting IMU slots or coordinate systems.

<!-- generated driver guide -->

## Senso glove protocols

![Senso protocol](../../../assets/icons/senso.svg)

Priority 10 / Senso **selected software baseline 4/4 complete**:independent protocol toolbox, selected Node TCP/UDP acquisition, canonical common handles, opt-in finite older-driver output and [authenticated server registry](../../../docs/haptics/SENSO-SERVER.md). DK3 pose/raw IMU/state and earlier driver pose/gesture retain original fields, clocks and bytes. The core opens no socket; optional Node modules supply only the selected backend. BLE/DK3 finite timing-stop remain gated; physical/model/firmware/runtime acceptance remains priority 1, last.

For live externally configured feeds, use `connectSenso` from `health-codec-node/senso`. It observes the selected MAC/hand/version before returning, and offers typed `read`, async iteration, reserved `inspect`, query allowlists and checked close. TCP follows demand; UDP uses bounded queues and explicitly selected ping. No vendor runtime or optional dependency is loaded. See the [minimal connection examples, all bounds, metadata permissions and cleanup receipts](../../../../health-codec-node/src/integrations/senso/README.md).

The [canonical common definition](../../../docs/haptics/SENSO-DEVICE.md) is available from `health-codec-node/senso/device`:few-line `createHealthApi` registration, profile/events/activity, typed native `.api`, awaited callbacks and a bounded latest cache. Stage 3 also supplies opt-in finite older-driver vibration and reserved own-effect stop with worker timers, pose freshness and checked output cleanup. The authenticated server/audience review is complete; see the hosting guide.

## Decode a packet or TCP stream

```ts
import { decodeSensoMessage, SensoDecoder } from 'health-codec/local/senso';

const frame = decodeSensoMessage(bytes, { protocol: 'dk3' }); // Complete UDP payload.
if (frame.kind === 'raw_data') console.log(frame.packet.data.imu_0);
if (frame.kind === 'position')
  console.log(frame.packet.data.ts, frame.packet.data.palm);
const decoder = new SensoDecoder({ protocol: 'dk3' });
for (const frame of decoder.push(tcpChunk)) onFrame(frame);
decoder.finish(); // On source EOF;reject an unterminated record.
```

Select `protocol:'dk3'` or `'driver'` explicitly. One canonical frame has `protocol`, `kind`, `packet` and `raw:{bytes,text}`. `packet` retains all native fields; unknown packet types have `kind:'unknown'`. The earlier driver does not inherit DK3 raw IMU/state or commands. Neither profile describes Bluetooth/RF packets or detects a device model/firmware.

Objects/arrays are owned and frozen. `raw.bytes` is an owned mutable copy; changing the caller's buffer or returned bytes cannot change the decoded tree. Original text, spaces, unknown fields, nulls, zeros and negative zero survive. String timestamps remain strings, including leading zeros and values beyond JavaScript's safe integer range. Duplicate keys, invalid UTF8, unsafe numeric integers and malformed known fields reject. Errors contain only a code, without source identifiers or packet content.

| Packet | Expected fields retained |
| --- | --- |
| `position` | MAC/name, optional version/fullname; hand, palm position/quaternion, five finger angles and optional native quaternion/position fields; optional wrist/shoulder |
| DK3 position extensions | String `ts`, gravity/linear-acceleration vectors, delta/tilt, thumb `q`/`quat2`, gesture array, `bone_N` dictionary, magnetometer vectors and radio fields |
| DK3 `raw_data` | Version/name/MAC/hand and every supplied `imu_N` eight-number tuple; explicit optional `imu_0`..`imu_8` hints |
| DK3 `state` | Flat MAC/version/hand, optional mode, calibration, frame counters, battery, voltage words, temperature and hardware text; absent fields stay absent |
| Driver `gesture` | MAC, hand, original gesture name and finger order; known pinch names have hints, future names remain strings |
| Unknown type | Whole bounded JSON, including discovery/configuration replies whose schemas are not published |

The driver documents quaternion order w, x, y, z. DK3's alternate fields and Unity engine example use distinct mappings; each array stays independent. No coordinate transformation, unit conversion, normalization or reconstructed skeleton is introduced. Palm position requires upstream tracking. Finger order is thumb, index, middle, third, little. Raw IMU tuples are **not labeled calibrated accelerometer/gyro readings**:public examples do not establish all slots' units/scales/status meanings. The sample includes `imu_8` despite the eight-IMU product summary; it is preserved.

The driver's battery/temperature schema shows arrays while its prose describes integer battery percentage. Both scalar and integer-array forms remain original. DK3 calibration is a native number, not an inferred boolean. The state example does not establish universal mode enums. Missing fields never become zero or false. The source string clock has no inferred epoch/tick unit.

## Bounds and framing

Defaults:1 MiB/frame, 65536 JSON values, depth 32, 1 MiB/input chunk, 256 frames/push. Explicit caps:16 MiB/frame or chunk, 1M values, depth 128, 16384 frames/push. `SensoDecoder` consumes LF-delimited TCP, retains optional CR in the payload, skips blank lines and handles arbitrary UTF8 splits. EOF with buffered bytes is `truncated`; a new stream needs a new decoder after parse/capacity/truncation failure. A failing push returns no partial batch.

A geometrically grown reusable buffer and one owned copy per completed frame avoid per-byte allocation and repeated whole-stream concatenation. Parse/value/depth budgets are independent. There is no callback queue, timer, keepalive, worker or acquisition loop in this entry; the transport controls demand/backpressure. Decode each UDP payload directly, without cross-datagram reassembly.

## Native command encoding

```ts
import { encodeSensoCommand } from 'health-codec/local/senso';

const command = encodeSensoCommand(
  { type: 'vibration', data: { type: 'index', code: '20 21 22' } },
  { protocol: 'dk3', transport: 'udp' },
);
// command.bytes are native JSON. This function does not dispatch them.
```

Transport is explicit:TCP adds one LF; UDP encodes one JSON object. `scope` describes query/connection/configuration/orientation/output for an embedding allowlist; it is not authorization. Extra fields, accessors, unknown options and fields from the other source protocol reject. Numeric negative zero stays a numeric `-0` token.

| Protocol | Native commands |
| --- | --- |
| `driver` | Targeted `vibration`:exact `dst`, finger name/index0..4, integer `dur`0..65536 ms, `str`0..10. Strength0 is documented early stop. `orientation` accepts HMD `yaw` in radians |
| `dk3` | `adapters`, `scan`, `connect`, `disconnect`, `ping`; `configure` left/right or MAC; optional side value `'1'` observed in PHP; named/indexed motor `vibration` with GUI-defined code |

DK3 codes accept documented strings (up to eight space-separated IDs) and the numeric form observed in official Unity source. Strings stay verbatim. `sensoDk3Effects` exposes all 34 named IDs from that sample for editor hints; these are observed labels, not a universal firmware table. Even `VibroNone` and duration-like names do not prove cancellation/completion. No duration, stop effect, loop mode or amplitude is inferred. Docs list numeric motor indexes0..6 despite naming six motors; index6 stays explicit and unmapped. Driver strength/duration is not translated to DK3 codes. No finite managed DK3 output is claimed without a documented effect-duration/stop contract.

## Setup and remaining source gaps

The [DK3 guide](https://files.senso.me/cpp/) requires the vendor connector and selected processing instance. Connector scanning/raw-management ports differ from processing tracking feeds:examples list53452 for connector, 53453/53454 for third-party instances, and 53450/53451 for configured hand feeds. These are source examples, not automatic connection defaults. Use the actual host configuration and intended MAC/hand; ports alone prove neither identity nor ownership. The UI handles calibration; this toolbox changes no files or settings.

Official cross-platform Unity uses UDP JSON and periodic `ping`; PHP demonstrates explicit scan/configure/connect/disconnect. Malformed/commented sample commands are not reproduced as working API claims. Future transport must bind the peer, filter exact glove identity, bound ingress/credits and separate read/control permissions. Browsers need an explicit gateway or app-native transport for TCP/UDP; the codec itself works in a browser worker without socket privileges.

[Android](https://files.senso.me/android/) requires matching BLE firmware. The official Unity bridge calls native `com.senso.api.GloveConn` methods for worker/connect/local JSON. This is not a pure-JS BLE packet schema. No Java/Unity plugin, AAR, native library, driver, firmware or calibration data is installed/shipped.

The [earlier vendor BLE contract](https://github.com/sensodevices/sdk-docs/blob/master/docs/ble_protocol.md) establishes a UUID family, little-endian blocks, sequence/counters and actuator patterns, but repeats the data UUID for several different short characteristic IDs and omits complete raw signedness/scales/service bindings. Current DK3 Android is a separate route. **Direct browser/Capacitor BLE decoding remains gated** on verified bindings and model/firmware contracts. No firmware flashing, persistent names/NV writes or calibration is automated.

## Validation and stages

29 focused checks cover native fields/clocks, ownership, negative zero, strict JSON/UTF8 budgets, all TCP split points, one-byte growth, EOF, commands, canonical wire and a real Node module worker. Reference checks decode the vendor page's four tracking/raw examples and observed state record, and independently compare six named effect packets plus all 34 sample effect IDs. Strict declarations, independent browser bundle/browser-worker and core-only offline install evidence are recorded in `senso-audit.json` when run.

1. **Done:** source/protocol audit, expected I/O types, owned parsing/framing, pure commands.
2. **Done:**optional Node TCP/UDP, peer/source identity, bounded queues/credits and shutdown.
3. **Done:**canonical selected common handles, typed native `.api`, callbacks, bounded cache and opt-in worker-owned finite older-driver vibration/own-effect stop. Pose freshness, finite timers, write ordering and sticky cleanup uncertainty are explicit; DK3 timing/stop remains gated. [Common/control guide](../../../docs/haptics/SENSO-DEVICE.md).
4. **Done:**[authenticated server/setup/resource/source/package review](../../../docs/haptics/SENSO-SERVER.md), including per-audience metadata/output admission and retained cross-session cleanup quarantine. Physical acceptance remains last.

[`source.json`](source.json) pins references and exact gaps. Vendor sample implementation and documentation prose are not redistributed.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · Host session · Node · sensoDevice

`health-codec-node/senso/device` · [Type declarations](../../../../health-codec-node/src/senso-device.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `sensoDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('status')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `currentNative`, `inspect`, `stats` |
| `device.api.connection()` | Connection members · `read`, `sendQuery`, `vibrate`, `stopVibration`, `inspect`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof sensoDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof sensoDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'events'
  | 'activity'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
