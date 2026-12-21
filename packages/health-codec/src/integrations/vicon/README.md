# Vicon Tracker OSC

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/VICON.md) · [API reference and types](#api-reference-and-types)

**Read tracked movement and event messages.** Enable the supported OSC output in Tracker and set the receiving UDP port.

**External resources** · [Vicon manual](https://help.vicon.com/download/attachments/344557651/Vicon%20Tracker%20User%20Guide.pdf)

<details>
<summary>Supported formats and testing limits</summary>

Selected Tracker4.3 OSC over UDP

Independent frame/model/event codec and passive worker proof. Actual Tracker/model/timecode/network acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | Network feed · Core | Read, subscribe, save messages |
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

### Choose a reading · Network feed · `viconOscDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/VICON.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viconOscDevice } from 'health-codec/local/vicon';

export async function runSensor({ input, metric, request }) {
  const sensor = viconOscDevice(input);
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

Map OSC addresses to channels. Use the frame identifier and completeness metadata before combining channel values.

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

[API reference and types for `viconOscDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Network feed · Node · viconOscUdpDevice</summary>

### Choose a reading · Network feed · `viconOscUdpDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/motion/VICON.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `udp`, `profile`, `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viconOscUdpDevice } from 'health-codec-node/vicon';

export async function runSensor({ options, metric, request }) {
  const sensor = viconOscUdpDevice(options);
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

Map OSC addresses to channels. Use the frame identifier and completeness metadata before combining channel values.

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

[API reference and types for `viconOscUdpDevice`](#api-2)

</details>

<!-- end overview -->

Integration ID: `vicon`. [Full guide](../../../docs/motion/VICON.md). [Route manifest](integration.json).

Owned [types](types.ts),[codec](codec.ts),[passive feed projection](client.ts),[common factory](device.ts). Public `health-codec/local/vicon`;optional built-in UDP `health-codec-node/vicon`. Native tools use only `.api`.

All six checked Tracker4.3 OSC families,exact native integer/float/timecode fields,explicit sensor bindings and raw bundle provenance. Shared OSC/feed/pull/UDP implementations own parsing,leases,buffering and lifecycle. Physical,current SDK/control/binary-UDP/VRPN/file acceptance remains separate.

<!-- generated driver guide -->

## Vicon Tracker OSC

`health-codec/local/vicon` independently decodes Tracker's documented OSC output and supplies typed common handles. `health-codec-node/vicon` adds a minimal passive UDP factory using Node built-ins. No Vicon SDK, Python, FFI, ROS, socket package or model download is required by this route. The licensed Tracker sender and its selected cameras/devices remain host supplied.

<img src="../../../assets/icons/vicon.svg" width="28" height="28" alt="Optical motion and device data">

This is the six-family OSC contract checked against the Tracker4.3 manual. It does not imply full Vicon DataStream SDK, Nexus, Shogun, VRPN, remote control or binary UDP Object Stream coverage. [Coverage and verification](../../../evidence/coverage/vicon-coverage.json), [owned integration](README.md).

## Minimal setup

```js
import { createHealthApi } from 'health-codec/api';
import { viconOscUdpDevice } from 'health-codec-node/vicon';

const tracker = createHealthApi({
  tracker: viconOscUdpDevice({
    profile: 'tracker-4.3-osc',
    source: {
      targetUserId: 'owner',
      connectionId: 'session',
      deviceId: 'selected-tracker',
      transport: 'udp',
    },
    udp: {
      localAddress: '127.0.0.1',
      localPort: 7000,
      remote: { address: '127.0.0.1' },
    },
    channels: {
      emg: [{ device: 'EMG', output: 'Analog', component: 'Ch1' }],
    },
  }),
}).device('tracker');
await tracker.start({});
const r = await tracker.getEmg();
if (r.status === 'ok') consume(r.data.emg.channels, r.raw.packet);
await tracker.disconnect();
```

Configure Tracker's OSC output separately with the intended destination, output categories and exact device/output/component names. Use actual interface/sender IPs for a remote system; optional `udp.remote.port` restricts the sender port. Port0 requests an OS-assigned listener port, readable after setup through `tracker.api.udp().address()`. Registration opens nothing. Setup binds only the selected socket; it does not start Tracker, discover cameras, change output settings, calibrate, record or import an SDK. Readiness establishes the listener, not physical tracking validity. The explicit source/peer selection is host attribution, not authenticated hardware or patient identity.

The default getters are `getActivity()` and `getEvents()`, plus the sensor keys explicitly supplied in `channels`. Optional `metrics` narrows that set. Sensor hints appear only when their channel bindings are present. Bindings name exact device/output/component triples; the host declares their meaning. No model/name/position heuristic, unit conversion, substring or wildcard matching is used. Duplicate configured addresses within one metric reject before acquisition. Received duplicate addresses remain separate in source order.

Supported explicit sensor keys: `emg`, `ecg`, `eeg`, `ppg`, `eda`, `pressure`, `temperature`, `accelerometer`, `gyroscope`, `magnetometer`, `power`, `respiration`. These keys describe host-selected channels, not proof that every Vicon setup supplies those sensors. Missing output is skipped rather than fabricated. A selected sensor returns `channels`, each retaining `device`, `output`, `component`, native `Float32Array` samples, finite mask, `unit:'native-unspecified'` and the complete original OSC message. No channel concatenation, alignment, oversampling ratio or device sample rate is inferred from Tracker's frame rate.

## Native output and expected types

| Address family | Typed native fields |
| --- | --- |
| `/vicon/frame` | Explicit signed 32 or exact signed 64 frame number, float frame-rate declaration, optional nine signed 32 timecode fields |
| `/vicon/seg/SEGMENT` or `/vicon/seg/SUBJECT/SEGMENT` | Global XYZ translation, original flat9 rotation matrix, subject/name |
| `/vicon/marker/MARKER` or `/vicon/marker/SUBJECT/MARKER` | Global XYZ translation, subject/name |
| `/vicon/unlabeled/N` | Original identifier text and XYZ translation; identifier is not stable across frames |
| `/vicon/2D/CAMERA` | Explicit centroid count, XY positions and radii |
| `/vicon/device/DEVICE/OUTPUT/COMPONENT` | Explicit sample count and native float samples |

All six documented families are parsed. Known addresses require exact OSC type tags, field arity and count/payload agreement. Segment matrices remain in source order; no transpose, axis remapping, quaternion conversion or anatomical transform runs. Camera/marker coordinates and device units stay unspecified at this boundary. Tracker-specific occlusion/confidence, quality thresholds and missing-data policies are not invented. Nonfinite native floats and signed zero remain visible with finite flags/masks; raw bytes preserve original IEEE32 NaN payload bits.

The manual calls the frame-number field `long` without fixing its OSC wire width. The received tag explicitly decides: `i` yields signed 32 `number`; `h` yields signed 64 `bigint`. `frame.numberType` discriminates that union in completion. There is no payload-size guess, unsigned reinterpretation or unsafe rounding. The optional timecode contains exactly `hours`, `minutes`, `seconds`, `frames`, `subframes`, `fieldFlag`, `standard`, `subframesPerFrame`, `userBits`. Native integers/flags/enums survive without interpretation. No timecode is manufactured when absent.

`getActivity()` returns the packet's frame declaration and original segment, marker, unlabeled and centroid records. `getEvents()` uses the authoritative `HealthEventBatch`: `data.events.data.events` has a device-frame clock and native frame-number code; `data.events.raw` retains the complete reading and `done:false`. A BigInt frame number remains exact in the clock/raw; its event code is decimal text because the shared event-code vocabulary allows strings/numbers. Native frame-rate declarations and timecode flags remain available in raw. No blink, gait, force/pressure conversion, derived velocity or clinical interpretation is added.

Every result retains the common `{data:{metric:...},raw}` envelope. `raw.packet` contains the full owned datagram, frame, typed records and every original OSC message. Unknown addresses/tags/future path shapes remain `kind:'unknown'` with opaque argument bytes; they are not promoted to sensor values. The ASCII OSC address is kept exactly, including case and zero-padded unlabeled/camera identifiers. There is no URL decoding, automatic escaping or pattern dispatch. Non-ASCII address extensions are outside this checked OSC profile.

## Native tools,clocks and completeness

```js
import {
  connectViconOsc,
  decodeViconOscDatagram,
} from 'health-codec/local/vicon';

const packet = decodeViconOscDatagram(bytes, {
  profile: 'tracker-4.3-osc',
});
const connection = await connectViconOsc({
  profile: 'tracker-4.3-osc',
  source,
  openDatagrams: (signal) => openSelectedHostDatagramFeed(signal),
});
const native = await connection.read();
const report = await connection.close();
```

Common native tools use only `.api`: `tracker.api.connection().read()`, `.stats()` and `.api.lastCloseResult`; Node adds `.api.udp().address()`/`.stats()`. Native reads expose every record, including unknown messages. Do not mix native reads with an active common getter/stream:all share one exclusive cursor. A common stream's return releases the reader but leaves passive acquisition/ring ownership active until disconnect. No background prefetch/parser/polling runs in the core/common layer.

The checked profile requires one root OSC bundle and exactly one `/vicon/frame` declaration per datagram. It never caches an earlier frame onto a later packet. Nested bundle timetags are preserved as exact outer-to-inner UInt64 words, including immediate`1n`, without NTP-era expansion, scheduling or synchronization. Common clocks are tagged `vicon-native-frame-no-utc` and use an explicit host connection/device clock ID. Host receipt time remains separate. No capture-time/UTC mapping, drift correction, loss estimate or frame-rate-to-device-time interpolation is inferred.

Each packet has `completeness:'datagram-only'`. Multiple bundles may refer to the same frame; they are not automatically merged, deduplicated, reordered or treated as a complete capture. OSC has no outer bundle byte count: a datagram that ends at a complete child-message boundary can remain a valid shorter bundle. The receiver therefore cannot infer missing later messages from a valid prefix. Partial/repeated/backwards/reset frame numbers remain native. Empty centroid/device arrays remain explicit source output, not missing zero-filled measurements.

The shared `health-codec/local/osc` implementation owns message/bundle framing and float/numeric decoding. EmotiBit's existing OSC adapter reuses it while retaining its float-array mapping and opaque non-float policy. `oscNumbers` explicitly supports `i/f/h/d`; `oscFloat32` is the fast pure-float path. Other argument types remain opaque at the framing boundary. This is a receive codec with source-specific projections, not a general OSC command dispatcher or timed scheduler.

## Bounds,workers and validation

Defaults/ceilings: datagram65,507 bytes; 256 total OSC containers/messages (maximum 4,096); nesting8 (maximum 16); numeric values per message4,096 (maximum 16,384, plus bounded count overhead). Limits and channel bindings are checked before acquisition. String terminators/ASCII/padding, element sizes, known types and exact field consumption are checked before delivery. Parsing is linear in the bounded datagram; one source byte copy supplies message subviews. Parsed containers/tuples are frozen; owned raw byte arrays, sample arrays and masks should be treated as read-only when shared.

The canonical datagram feed shares physical ownership/deadline/late-close handling across Vicon, EmotiBit and MVN. Native open/read deadlines default 15 seconds (maximum 300 seconds); close acknowledgment defaults 2 seconds (maximum 30 seconds). Abort/fault closes the owned feed; late-opened transports are closed and unsettled transports remain fenced from reuse. Diagnostics contain codes rather than source names/sample text.

Node uses the existing selected-peer UDP receiver:one256-datagram/1 MiB constant-time ring by default, up to 4,096datagrams/16 MiB. Wrong peers are counted before protocol parsing. Oversize/overflow closes visibly and releases retained bytes; there is no silent eviction or network-backpressure claim. Closing this passive listener cannot stop Tracker/cameras; `nativeAcquisitionStopped:false` remains explicit. Kernel/network loss is outside this application queue bound.

Register the same factory in an existing device-module and use [the acquisition-worker server](../../../docs/api/SERVER.md) for HTTP/socket integrations. The real UDP socket and decoder then run in that worker; the existing authorization rules own device/target-user access. Browsers can parse explicitly supplied host feeds in module workers or use the existing authenticated remote client. This implementation adds no browser UDP API or separate gateway/server.

Validation includes25 new focused tests, 20 independently generated Python struct vectors, positive/negative public TypeScript consumers, actual loopback UDP, authenticated worker HTTP and an actual browser module worker. Frame int64, timetags, NaN payload bits, signed zero, infinity, source ownership and sensor/raw hints survive the installed-package path without an optional backend. Focused EmotiBit/MVN regressions cover the extracted framing/transport boundaries; the full suite was not rerun. An original representative icon is included in the README and icon manifest.

Primary references: [Tracker4.3 manual, 2025-07-29 Revision1, pages287–290](https://help.vicon.com/download/attachments/344557651/Vicon%20Tracker%20User%20Guide.pdf), [vendor OSC documentation](https://vicon-help.atlassian.net/wiki/spaces/Tracker41/pages/14321163), and [OSC1.0 numeric/bundle contract](https://opensoundcontrol.stanford.edu/spec-1_0.html). The implementation and test data are original; no vendor manual, SDK, recording or binary is redistributed.

Physical Tracker/cameras/device samples, current vendor output/bitness/platform behavior and sustained acquisition acceptance remain untested. Full DataStream SDK, Tracker remote-control API, VRPN, binary UDP Object Stream, video and file exports require separate verified contracts/runtimes. Their omission is explicit in the coverage report.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Network feed · Core · viconOscDevice

`health-codec/local/vicon` · [Type declarations](../../../dist/local/vicon.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `viconOscDevice(input)` | The driver to register as `sensor`. |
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
  input: Parameters<typeof viconOscDevice>[0];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof viconOscDevice>;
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
<summary>Your selected channels · Network feed · Node · viconOscUdpDevice</summary>

`health-codec-node/vicon` · [Type declarations](../../../../health-codec-node/src/vicon.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `viconOscUdpDevice(options)` | The driver to register as `sensor`. |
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
  options: Parameters<typeof viconOscUdpDevice>[0];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof viconOscUdpDevice>;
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
