# Xsens MVN network stream

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/XSENS.md) · [API reference and types](#api-reference-and-types)

**Read motion frames from an MVN session.** Enable the supported MXTP12 output and choose the receiving network port.

**External resources** · [Xsens network protocol](https://www.xsens.com/hubfs/Downloads/Manuals/MVN_real-time_network_streaming_protocol_specification.pdf)

<details>
<summary>Supported formats and testing limits</summary>

Selected MVN MXTP12 UDP stream

Independent fragments, native clocks and passive worker/HTTP proof. Actual MVN/runtime/hardware acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | App-supplied data · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Network feed · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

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

### Choose a reading · App-supplied data · `mvnDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/XSENS.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `characterId`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mvnDevice } from 'health-codec/local/xsens';

export async function runSensor({ input, metric, request }) {
  const sensor = mvnDevice(input);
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

Select the character and motion fields. Use the sample counter and time code to associate readings with one frame.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `write`, `stats`, `close` |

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

[API reference and types for `mvnDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Network feed · Node · mvnUdpDevice</summary>

### Choose a reading · Network feed · `mvnUdpDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/motion/XSENS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `udp`, `profile`, `source`, `characterId`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { mvnUdpDevice } from 'health-codec-node/xsens';

export async function runSensor({ options, metric, request }) {
  const sensor = mvnUdpDevice(options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ options, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select the character and motion fields. Use the sample counter and time code to associate readings with one frame.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats`, `udp` |
| `device.api.connection()` | `read`, `write`, `stats`, `close` |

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

[API reference and types for `mvnUdpDevice`](#api-2)

</details>

<!-- end overview -->

Integration ID: `xsens`. [Full guide](../../../docs/motion/XSENS.md). [Machine-readable routes](integration.json).

Owned [native types](types.ts), [bounded codec](codec.ts), [feed projection](client.ts), [common factory](device.ts). Public import: `health-codec/local/xsens`; optional passive UDP: `health-codec-node/xsens`. Canonical native tools use `.api`.

Modern MXTP12-layout/profile coverage with explicit fragments/native clocks. Shared pull/feed/selected-UDP lifecycles own cancellation,buffering and physical feed leases. No vendor SDK,ROS or automatic backend downloads. Physical/current sender acceptance and direct XME/MTi/DOT,TCP and file routes remain separate.

<!-- generated driver guide -->

## Xsens MVN network streaming

The independent `health-codec/local/xsens` parser and device handle receive MVN Analyze/Animate network output. The optional `health-codec-node/xsens` entry supplies passive UDP with Node built-ins. No Xsens SDK, ROS, native library, Python or socket package is installed or downloaded by either route. The sender application and its device/license remain host supplied. This is MVN network coverage; XME direct suit controls, MTi serial and DOT BLE are separate integrations.

<img src="../../../assets/icons/xsens.svg" width="28" height="28" alt="Body motion stream">

## Minimal setup

```js
import { createHealthApi } from 'health-codec/api';
import { mvnUdpDevice } from 'health-codec-node/xsens';

const suit = createHealthApi({
  suit: mvnUdpDevice({
    profile: 'mvn2019-cpp68',
    characterId: 0,
    source: {
      targetUserId: 'owner',
      connectionId: 'session',
      deviceId: 'selected-mvn',
      transport: 'udp',
    },
    udp: {
      localAddress: '127.0.0.1',
      localPort: 9763,
      remote: { address: '127.0.0.1' },
    },
    metrics: [
      'activity',
      'accelerometer',
      'gyroscope',
      'magnetometer',
      'profile',
      'events',
    ],
  }),
}).device('suit');
await suit.start({});
const r = await suit.getActivity();
if (r.status === 'ok' && r.data.activity.kind === 'quaternion') {
  consume(r.data.activity.segments, r.raw.packet.raw);
}
await suit.disconnect();
```

Configure the authorized MVN Network Streamer separately to send its selected datagrams to this listener. Choose the actual sender IP and optional exact sender port; use the network interface address for a remote sender. Port0 requests an OS-assigned local port, accessible at `suit.api.udp().address()` after setup. No network discovery, multicast, sender configuration, calibration or recording command runs automatically. The source identity and character selection are host declarations, not authenticated hardware/patient identity. Native MVN metadata may contain participant/device labels; it remains in the explicit raw/profile payload.

Registration opens nothing. Setup binds one exclusive selected socket and starts receiving; it does not wait for a pose, infer a model, or prove live acquisition. MVN can stream playback and live capture. The listener cannot distinguish those modes from these datagrams. An idle source has no protocol polling, sender keepalive or background decoder. UDP already received by the socket is retained in a bounded ring until read or disconnect.

## Common getters and native data

Only the explicitly selected getters appear in completion/capabilities. Every result has the common `{data:{metric:...},raw}` envelope. The concrete source shapes remain typed:

| Getter | Data |
| --- | --- |
| `getActivity()` | Discriminated native Euler/quaternion/Unity pose, points, joints, linear/angular/tracker kinematics or center-of-mass fragment |
| `getAccelerometer()` | Native type21 segment-global acceleration or type23 sensor-local acceleration, with segment IDs and explicit frame |
| `getGyroscope()` | Native type22 segment-global angular velocity or type23 sensor-local angular velocity |
| `getMagnetometer()` | Native type23 sensor-local magnetic field |
| `getProfile()` | One metadata tag update or one scaling/null-pose subset; no automatic cache/merge |
| `getEvents()` | Canonical `HealthEventBatch` for native type25 time-code strings, with device-millisecond clocks and original reading |

Motion batches retain time code, sample counter, fragment index/final flag and `completeness:'datagram-only'`. Each vector retains XYZ order, segment ID, `finite` flag, `unit:'native-unspecified'` and sensor-local versus segment-global frame. These are different measurements: segment-global acceleration is not automatically equated to local sensor acceleration or free acceleration. The entire tracker data, including free acceleration and orientation, remains accessible in `raw.packet.data` and activity.

Native quaternions retain real, i, j, k order and original magnitudes/signs. No quaternion normalization, radian/degree conversion, coordinate rotation, parent/child transform, skeleton solving, anthropometric calibration or Unity retargeting is performed. The older protocol PDF and newer manual disagree on position units and some record layouts. This boundary leaves physical units unspecified and preserves the exact source values. Header body/prop/finger counts are retained as declarations; no segment name, prop/finger mapping or anatomical topology is inferred from them. Unity's relative positions/order/handedness remain separate from ordinary quaternion pose.

Native nonfinite float values and signed zero survive with `finite:false` on their affected record. They are not replaced with zero, interpolated or hidden. Native raw bytes preserve IEEE32 payload bits even when JavaScript represents several native NaN encodings as NaN. Parsed headers, records, vectors and containers are frozen. `raw.packet.raw` is a newly owned byte snapshot, including reserved/unknown bytes; callers should treat that byte array as read-only when sharing it.

Metadata text retains duplicate/unknown tags, additional colons, blank values and malformed lines in order. Scaling packets retain named segment origins, point IDs, flags and point positions. A point-only update does not become a complete skeleton. Time-code strings are not converted to UTC, dates or recording identity. The event wrapper uses the same authoritative `HealthEventBatch` shape as other integrations: `data.events.data.events`, `data.events.raw` and `done:false`.

## Explicit wire profile and native tools

The single checked input profile is `mvn2019-cpp68`: modern24-byte MXTP headers with exact payload length, the documented fixed layouts, length-prefixed UTF8 strings, and the vendor C++68-byte tracker layout. There is no size-based layout guess or pre-2019 fallback. Unknown two-character hex type codes retain their entire datagram as `kind:'unknown'`; known types with malformed/unsupported lengths fail visibly.

| Type | Native layout | Bytes per item / payload |
| --- | --- | --- |
| 01 | Segment ID, position XYZ, Euler XYZ | 28/item |
| 02 | Segment ID, position XYZ, quaternion real/i/j/k | 32/item |
| 03 | Point ID, position XYZ | 16/item |
| 05 | Unity segment ID, position XYZ, quaternion | 32/item |
| 12 | Signed 32 byte length followed by UTF8 tag text | Variable |
| 13 | Segment count, names/origins, point count, IDs/names/flags/positions | Variable |
| 20 | Parent/child point IDs, joint XYZ rotations | 20/item |
| 21 | Segment ID, position, velocity, acceleration XYZ | 40/item |
| 22 | Segment ID, quaternion, angular velocity/acceleration XYZ | 44/item |
| 23 | Segment ID, quaternion, free/local acceleration, local gyro, local magnetic XYZ | 68/item |
| 24 | Center-of-mass position XYZ | 12/payload |
| 25 | Signed 32 byte length and `HH:MM:SS.mmm` string | 16/payload |

The PDF's older44-byte type23 and the pinned C++68-byte type23 are incompatible. The selected profile implements the latter, with no automatic fallback. Type13 follows the PDF's full segment-count/point-count structure; undocumented signed sentinel/omitted-count variants fail rather than being guessed. Type24 accepts only the audited12-byte form; newer extended payloads need their own verified contract. Raw type05 IDs remain original; no ordinary-pose segment map is reused. These limitations are tracked in [coverage](../../../evidence/coverage/xsens-coverage.json).

```js
import { decodeMvnDatagram, connectMvn } from 'health-codec/local/xsens';

const packet = decodeMvnDatagram(selectedBytes, {
  profile: 'mvn2019-cpp68',
});

// Browser/worker/custom bridge: the host explicitly supplies its owned feed.
const connection = await connectMvn({
  profile: 'mvn2019-cpp68',
  characterId: 0,
  source,
  openDatagrams: (signal) => openSelectedHostDatagramFeed(signal),
});
const native = await connection.read(); // every character,unknown code and partial datagram
const report = await connection.close();
```

Native tools use only `.api`: common handles expose `suit.api.connection().read()`, `.stats()` and `.api.lastCloseResult`; Node adds `.api.udp().address()`/`.stats()`. Do not read through native tools while a common getter/stream owns the cursor. Common getters skip other characters and unrelated kinds, with the shared bounded skip budget. Native `read()` retains all characters without silently dropping them. A common `.stream('activity')` reads successive native fragments with consumer credit; stopping a reader releases its lease but leaves the socket/ring active until disconnect. There is no acquisition queue outside the selected socket ring and no prefetch in the common/parser layer.

## Clocks, fragments and resource bounds

Header time codes remain unsigned 32 elapsed recording milliseconds, tagged `mvn-recording-milliseconds-no-utc`. A clock ID includes the explicit host connection/device and native character. Repeated, backwards, wrapped/reset time codes and sample counters remain original. The sample counter is not a sample time or proof of missing network data: the sender may deliberately skip frames. Host receipt time remains separate. No UTC/drift/transport-delay correction, inferred sample rate or reset epoch is added.

The datagram-counter high bit is the final-fragment flag; the lower7 bits are the index. Each decoded reading is **one datagram**. Receiving a final fragment does not prove earlier fragments arrived. There is no implicit frame assembly, deduplication, reordering, loss interpolation or cross-type synchronization. Do not treat successive getter results as a simultaneous pose/IMU sample; use a native packet's complete fields for measurements it actually contains.

Defaults: one datagram65,507 bytes maximum; string8,192 bytes; scaling4,096items; native whole-open/read deadline15 seconds (maximum 300 seconds); close deadline2 seconds (maximum 30 seconds). Limits are validated before acquisition. Packet size/count, UTF8, field boundaries and exact payload consumption are checked. Strings/counts cannot trigger unbounded allocation. The shared feed owns one reader, tracks pending native operations, closes late arrivals after cancellation, and fences an unsettled transport from reuse.

The Node receiver defaults to a256-datagram/1 MiB fixed-capacity ring (max 4,096/16 MiB). Enqueue/dequeue are constant time and released slots lose their payload references. A selected-peer oversized packet or ring overflow closes visibly, clears retained bytes and returns a capacity failure. No silent eviction or network backpressure claim is made. UDP kernel/network loss remains outside this application bound. Unrelated peers are counted and filtered before parsing. Disconnect clears read deadlines, rings and the owned socket; its report separates socket acknowledgment from upstream acquisition. `nativeAcquisitionStopped:false` remains explicit because closing a passive listener cannot stop the suit/application.

RPC/HTTP/socket applications reuse the existing [server](../../../docs/api/SERVER.md), request handlers and authorization/source ownership. Register `mvnUdpDevice` in a host device-module and use `startHealthDemoWorker`; UDP receipt, decoding and common reads then run in that acquisition worker. Browsers have no native UDP socket in this implementation; use an explicitly supplied host feed or the existing authenticated browser client. No parallel gateway or MVN-specific HTTP server is shipped.

## Sources and validation

Primary references: [MV0305P Revision N protocol specification](https://www.xsens.com/hubfs/Downloads/Manuals/MVN_real-time_network_streaming_protocol_specification.pdf), [2025 vendor manual](https://www.movella.com/hubfs/User_Manual_Xsens%202025.pdf), and [vendor-owned ROS2 SDK source](https://github.com/xsens/xsens_mvn_ros2/tree/eaddae59d4a37a9e6a4dc4788bfd9336af2637b4/src/deps/xsens_mvn_sdk). Exact source blobs are listed in the coverage report. The implementation is original; no vendor SDK, PDF, ROS implementation or binary is redistributed. In particular, the parser preserves quaternion floats rather than adopting the reference parser's degree-conversion step.

The 28 new focused tests cover all 12 layouts, 38 independently generated Python struct vectors, ownership across the EmotiBit/MVN boundary, malformed/truncated/oversized packets, raw float bits, metadata, partial counters, late opening/forced cleanup and the selected common types. Actual loopback UDP, ring wrapping/overflow and authenticated worker HTTP are exercised, including NaN payload bits, signed zero, infinity and partial fragments through the wire codec. An actual browser module worker decodes all 38 vectors and runs the common getters. Public consumer type checks and dependency-isolated installed-package proofs cover both imports and cross-vendor feed ownership. Another 79 existing EmotiBit native/OSC/UDP/Wi-Fi/server checks pass after the lifecycle/transport extraction; the full suite was not rerun.

Physical suits, current sender versions/network configurations, licensed live/playback behavior and sustained acquisition acceptance remain untested. Direct XME/MTi/DOT access, TCP framing, MVNX/MVNB exports, complete skeleton assembly and additional control/log formats need separate verified implementations.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · App-supplied data · Core · mvnDevice

`health-codec/local/xsens` · [Type declarations](../../../dist/local/xsens.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `mvnDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `write`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  input: Parameters<typeof mvnDevice>[0];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof mvnDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Network feed · Node · mvnUdpDevice</summary>

`health-codec-node/xsens` · [Type declarations](../../../../health-codec-node/src/xsens.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `mvnUdpDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats`, `udp` |
| `device.api.connection()` | Connection members · `read`, `write`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof mvnUdpDevice>[0];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof mvnUdpDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
