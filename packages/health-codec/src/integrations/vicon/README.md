# Vicon Tracker OSC

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../docs/motion/VICON.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected Tracker4.3 OSC over UDP**

Independent frame/model/event codec and passive worker proof. Actual Tracker/model/timecode/network acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · Network feed. Expand the other options below for their setup and examples.

### Network feed · `viconOscDevice`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/motion/VICON.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`input` uses `{ profile, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viconOscDevice } from 'health-codec/local/vicon';

const sensor = viconOscDevice(input);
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

| While connected | `viconOscDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `write`, `stats`, `close` |

Map OSC addresses to channels. Use the frame identifier and completeness metadata before combining channel values. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>viconOscUdpDevice · Network feed · health-codec-node/vicon</summary>

### Network feed · `viconOscUdpDevice`

#### Setup

**Node host** · `health-codec-node`.

Supply `options` when creating the driver. See the [driver guide](../../../docs/motion/VICON.md) for the accepted values. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`options` uses `{ udp, profile, source }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { viconOscUdpDevice } from 'health-codec-node/vicon';

const sensor = viconOscUdpDevice(options);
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

| While connected | `viconOscUdpDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats`, `udp` |
| `device.api.connection()` | `read`, `write`, `stats`, `close` |

Map OSC addresses to channels. Use the frame identifier and completeness metadata before combining channel values. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<!-- end overview -->

Integration ID: `vicon`. [Full guide](../../../docs/motion/VICON.md). [Route manifest](integration.json).

Owned [types](types.ts),[codec](codec.ts),[passive feed projection](client.ts),[common factory](device.ts). Public `health-codec/local/vicon`;optional built-in UDP `health-codec-node/vicon`. Native tools use only `.api`.

All six checked Tracker4.3 OSC families,exact native integer/float/timecode fields,explicit sensor bindings and raw bundle provenance. Shared OSC/feed/pull/UDP implementations own parsing,leases,buffering and lifecycle. Physical,current SDK/control/binary-UDP/VRPN/file acceptance remains separate.

<!-- generated driver guide -->

## Vicon Tracker OSC

`health-codec/local/vicon` independently decodes Tracker's documented OSC output and supplies typed common handles. `health-codec-node/vicon` adds a minimal passive UDP factory using Node built-ins. No Vicon SDK,Python,FFI,ROS,socket package or model download is required by this route. The licensed Tracker sender and its selected cameras/devices remain host supplied.

<img src="../../../assets/icons/vicon.svg" width="28" height="28" alt="Optical motion and device data">

This is the six-family OSC contract checked against the Tracker4.3 manual. It does not imply full Vicon DataStream SDK,Nexus,Shogun,VRPN,remote control or binary UDP Object Stream coverage. [Coverage and verification](../../../evidence/coverage/vicon-coverage.json),[owned integration](README.md).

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

Configure Tracker's OSC output separately with the intended destination,output categories and exact device/output/component names. Use actual interface/sender IPs for a remote system; optional `udp.remote.port` restricts the sender port. Port0 requests an OS-assigned listener port,readable after setup through `tracker.api.udp().address()`. Registration opens nothing. Setup binds only the selected socket;it does not start Tracker,discover cameras,change output settings,calibrate,record or import an SDK. Readiness establishes the listener,not physical tracking validity. The explicit source/peer selection is host attribution,not authenticated hardware or patient identity.

The default getters are `getActivity()` and `getEvents()`,plus the sensor keys explicitly supplied in `channels`. Optional `metrics` narrows that set. Sensor hints appear only when their channel bindings are present. Bindings name exact device/output/component triples;the host declares their meaning. No model/name/position heuristic,unit conversion,substring or wildcard matching is used. Duplicate configured addresses within one metric reject before acquisition. Received duplicate addresses remain separate in source order.

Supported explicit sensor keys: `emg`, `ecg`, `eeg`, `ppg`, `eda`, `pressure`, `temperature`, `accelerometer`, `gyroscope`, `magnetometer`, `power`, `respiration`. These keys describe host-selected channels,not proof that every Vicon setup supplies those sensors. Missing output is skipped rather than fabricated. A selected sensor returns `channels`,each retaining `device`, `output`, `component`,native `Float32Array` samples,finite mask,`unit:'native-unspecified'` and the complete original OSC message. No channel concatenation,alignment,oversampling ratio or device sample rate is inferred from Tracker's frame rate.

## Native output and expected types

| Address family | Typed native fields |
| --- | --- |
| `/vicon/frame` | Explicit signed32 or exact signed64 frame number,float frame-rate declaration,optional nine signed32 timecode fields |
| `/vicon/seg/SEGMENT` or `/vicon/seg/SUBJECT/SEGMENT` | Global XYZ translation,original flat9 rotation matrix,subject/name |
| `/vicon/marker/MARKER` or `/vicon/marker/SUBJECT/MARKER` | Global XYZ translation,subject/name |
| `/vicon/unlabeled/N` | Original identifier text and XYZ translation;identifier is not stable across frames |
| `/vicon/2D/CAMERA` | Explicit centroid count,XY positions and radii |
| `/vicon/device/DEVICE/OUTPUT/COMPONENT` | Explicit sample count and native float samples |

All six documented families are parsed. Known addresses require exact OSC type tags,field arity and count/payload agreement. Segment matrices remain in source order;no transpose,axis remapping,quaternion conversion or anatomical transform runs. Camera/marker coordinates and device units stay unspecified at this boundary. Tracker-specific occlusion/confidence,quality thresholds and missing-data policies are not invented. Nonfinite native floats and signed zero remain visible with finite flags/masks;raw bytes preserve original IEEE32 NaN payload bits.

The manual calls the frame-number field `long` without fixing its OSC wire width. The received tag explicitly decides: `i` yields signed32 `number`;`h` yields signed64 `bigint`. `frame.numberType` discriminates that union in completion. There is no payload-size guess,unsigned reinterpretation or unsafe rounding. The optional timecode contains exactly `hours`, `minutes`, `seconds`, `frames`, `subframes`, `fieldFlag`, `standard`, `subframesPerFrame`, `userBits`. Native integers/flags/enums survive without interpretation. No timecode is manufactured when absent.

`getActivity()` returns the packet's frame declaration and original segment,marker,unlabeled and centroid records. `getEvents()` uses the authoritative `HealthEventBatch`: `data.events.data.events` has a device-frame clock and native frame-number code;`data.events.raw` retains the complete reading and `done:false`. A BigInt frame number remains exact in the clock/raw;its event code is decimal text because the shared event-code vocabulary allows strings/numbers. Native frame-rate declarations and timecode flags remain available in raw. No blink,gait,force/pressure conversion,derived velocity or clinical interpretation is added.

Every result retains the common `{data:{metric:...},raw}` envelope. `raw.packet` contains the full owned datagram,frame,typed records and every original OSC message. Unknown addresses/tags/future path shapes remain `kind:'unknown'` with opaque argument bytes;they are not promoted to sensor values. The ASCII OSC address is kept exactly,including case and zero-padded unlabeled/camera identifiers. There is no URL decoding,automatic escaping or pattern dispatch. Non-ASCII address extensions are outside this checked OSC profile.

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

Common native tools use only `.api`: `tracker.api.connection().read()`, `.stats()` and `.api.lastCloseResult`;Node adds `.api.udp().address()`/`.stats()`. Native reads expose every record,including unknown messages. Do not mix native reads with an active common getter/stream:all share one exclusive cursor. A common stream's return releases the reader but leaves passive acquisition/ring ownership active until disconnect. No background prefetch/parser/polling runs in the core/common layer.

The checked profile requires one root OSC bundle and exactly one `/vicon/frame` declaration per datagram. It never caches an earlier frame onto a later packet. Nested bundle timetags are preserved as exact outer-to-inner UInt64 words,including immediate`1n`,without NTP-era expansion,scheduling or synchronization. Common clocks are tagged `vicon-native-frame-no-utc` and use an explicit host connection/device clock ID. Host receipt time remains separate. No capture-time/UTC mapping,drift correction,loss estimate or frame-rate-to-device-time interpolation is inferred.

Each packet has `completeness:'datagram-only'`. Multiple bundles may refer to the same frame;they are not automatically merged,deduplicated,reordered or treated as a complete capture. OSC has no outer bundle byte count: a datagram that ends at a complete child-message boundary can remain a valid shorter bundle. The receiver therefore cannot infer missing later messages from a valid prefix. Partial/repeated/backwards/reset frame numbers remain native. Empty centroid/device arrays remain explicit source output,not missing zero-filled measurements.

The shared `health-codec/local/osc` implementation owns message/bundle framing and float/numeric decoding. EmotiBit's existing OSC adapter reuses it while retaining its float-array mapping and opaque non-float policy. `oscNumbers` explicitly supports `i/f/h/d`;`oscFloat32` is the fast pure-float path. Other argument types remain opaque at the framing boundary. This is a receive codec with source-specific projections,not a general OSC command dispatcher or timed scheduler.

## Bounds,workers and validation

Defaults/ceilings: datagram65,507bytes;256 total OSC containers/messages (maximum4,096);nesting8 (maximum16);numeric values per message4,096 (maximum16,384,plus bounded count overhead). Limits and channel bindings are checked before acquisition. String terminators/ASCII/padding,element sizes,known types and exact field consumption are checked before delivery. Parsing is linear in the bounded datagram;one source byte copy supplies message subviews. Parsed containers/tuples are frozen;owned raw byte arrays,sample arrays and masks should be treated as read-only when shared.

The canonical datagram feed shares physical ownership/deadline/late-close handling across Vicon,EmotiBit and MVN. Native open/read deadlines default15seconds (maximum300seconds);close acknowledgment defaults2seconds (maximum30seconds). Abort/fault closes the owned feed;late-opened transports are closed and unsettled transports remain fenced from reuse. Diagnostics contain codes rather than source names/sample text.

Node uses the existing selected-peer UDP receiver:one256-datagram/1MiB constant-time ring by default,up to4,096datagrams/16MiB. Wrong peers are counted before protocol parsing. Oversize/overflow closes visibly and releases retained bytes;there is no silent eviction or network-backpressure claim. Closing this passive listener cannot stop Tracker/cameras;`nativeAcquisitionStopped:false` remains explicit. Kernel/network loss is outside this application queue bound.

Register the same factory in an existing device-module and use [the acquisition-worker server](../../../docs/api/SERVER.md) for HTTP/socket integrations. The real UDP socket and decoder then run in that worker;the existing authorization rules own device/target-user access. Browsers can parse explicitly supplied host feeds in module workers or use the existing authenticated remote client. This implementation adds no browser UDP API or separate gateway/server.

Validation includes25 new focused tests,20 independently generated Python struct vectors,positive/negative public TypeScript consumers,actual loopback UDP,authenticated worker HTTP and an actual browser module worker. Frame int64,timetags,NaN payload bits,signed zero,infinity,source ownership and sensor/raw hints survive the installed-package path without an optional backend. Focused EmotiBit/MVN regressions cover the extracted framing/transport boundaries;the full suite was not rerun. An original representative icon is included in the README and icon manifest.

Primary references: [Tracker4.3 manual,2025-07-29 Revision1,pages287–290](https://help.vicon.com/download/attachments/344557651/Vicon%20Tracker%20User%20Guide.pdf),[vendor OSC documentation](https://vicon-help.atlassian.net/wiki/spaces/Tracker41/pages/14321163),and [OSC1.0 numeric/bundle contract](https://opensoundcontrol.stanford.edu/spec-1_0.html). The implementation and test data are original;no vendor manual,SDK,recording or binary is redistributed.

Physical Tracker/cameras/device samples,current vendor output/bitness/platform behavior and sustained acquisition acceptance remain untested. Full DataStream SDK,Tracker remote-control API,VRPN,binary UDP Object Stream,video and file exports require separate verified contracts/runtimes. Their omission is explicit in the coverage report.
