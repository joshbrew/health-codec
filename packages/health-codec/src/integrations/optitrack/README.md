# OptiTrack NatNet4.2

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/OPTITRACK.md) · [API reference and types](#api-reference-and-types)

**Read tracked objects and motion frames.** Enable the compatible NatNet output and choose the receiving network interface.

**External resources** · [OptiTrack developer guide](https://docs.optitrack.com/developer-tools/natnet-sdk/natnet-4.5)

<details>
<summary>Supported formats and testing limits</summary>

Selected NatNet4.2 UDP/multicast frames and model descriptions

Independent full-frame codec and passive worker/HTTP proof. Actual Motive/runtime, other versions and hardware pending.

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

### Choose a reading · App-supplied data · `natNetDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/OPTITRACK.md).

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
import { natNetDevice } from 'health-codec/local/optitrack';

export async function runSensor({ input, metric, request }) {
  const sensor = natNetDevice(input);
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

Select devices or plates by ID. A frame carries a frame number, timestamp and per-channel samples. A single frame can include several samples.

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

[API reference and types for `natNetDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Network feed · Node · natNetUdpDevice</summary>

### Choose a reading · Network feed · `natNetUdpDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/motion/OPTITRACK.md).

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
import { natNetUdpDevice } from 'health-codec-node/optitrack';

export async function runSensor({ options, metric, request }) {
  const sensor = natNetUdpDevice(options);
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

Select devices or plates by ID. A frame carries a frame number, timestamp and per-channel samples. A single frame can include several samples.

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

[API reference and types for `natNetUdpDevice`](#api-2)

</details>

<!-- end overview -->

Integration ID: `optitrack`. [Full guide](../../../docs/motion/OPTITRACK.md). [Route manifest](integration.json).

Owned [types](types.ts),[codec](codec.ts),[passive client](client.ts),[common factory](device.ts). Public `health-codec/local/optitrack`;optional selected UDP/IPv4 multicast `health-codec-node/optitrack`. Native tools use `.api`.

Checked4.2 frames,seven model-description types,server metadata/logs/responses and exact raw clocks/packets. Shared feed/pull/UDP implementations own leases,buffering and lifecycle. No SDK,negotiation or backend download. Other profiles,active command sessions and physical/current sender acceptance remain separate.

<!-- generated driver guide -->

## OptiTrack NatNet4.2

`health-codec/local/optitrack` independently decodes the checked NatNet4.2 wire profile and exposes familiar typed device handles. `health-codec-node/optitrack` supplies passive UDP and explicitly selected IPv4 multicast through the shared Node transport. No NatNet DLL, Python, FFI, ROS or socket SDK is installed or downloaded by this route.

<img src="../../../assets/icons/optitrack.svg" width="28" height="28" alt="Optical pose and analog acquisition">

This is a specific4.2 packet contract, not a claim of automatic compatibility with every Motive/NatNet version. Current vendor documentation also describes4.5; that profile was not implemented from the older sample. [Coverage/source pins](../../../evidence/coverage/optitrack-coverage.json), [owned source](README.md).

## Minimal setup

```js
import { createHealthApi } from 'health-codec/api';
import { natNetUdpDevice } from 'health-codec-node/optitrack';

const mocap = createHealthApi({
  mocap: natNetUdpDevice({
    profile: 'natnet-4.2',
    source: {
      targetUserId: 'owner',
      connectionId: 'session',
      deviceId: 'selected-motive',
      transport: 'udp',
    },
    udp: {
      localAddress: '0.0.0.0',
      localPort: 1511,
      remote: { address: selectedMotiveIp },
      multicast: {
        group: '239.255.42.99',
        interfaceAddress: selectedLocalAdapterIp,
      },
    },
    channels: {
      emg: [{ kind: 'device', id: selectedDeviceId, channel: 0 }],
    },
  }),
}).device('mocap');
await mocap.start({});
const r = await mocap.getActivity();
if (r.status === 'ok') consume(r.data.activity.rigidBodies, r.raw.packet);
await mocap.disconnect();
```

Configure and enable the authorized sender separately. Its actual bitstream must match4.2. Vendor documentation maps4.2 to Motive3.2; newer Motive multicast uses its own current bitstream and cannot be version-selected per receiving client. The vendor's explicit version-selection workflow applies to a registered unicast client. This passive receiver does not perform that handshake or its keepalive. For a newer sender, an authorized host SDK/session/forwarder must supply the expected4.2 packets; there is no automatic negotiation, downgrade, discovery or private command.

Registration opens nothing. Setup binds the selected listener and, only when configured, joins the literal IPv4 group on the selected interface. Peer IP and optional peer port are filtered before parsing. Group/interface/peer selections are snapshotted, so caller mutation after registration cannot retarget the socket. Closing releases socket membership. Membership is not proof of the incoming destination group or authenticated device/patient identity; source/peer attribution remains host supplied. Native server advertisements never alter connection settings automatically.

For an explicit forwarding feed, omit `multicast`, bind its chosen local IP/port and require its sender IP/optional port. Port0 requests an OS-assigned listener port, available after setup via `.api.udp().address()`. Browsers have no UDP/multicast socket in this implementation; use an explicitly supplied host datagram feed or the existing authenticated remote client. No vendor runtime or separate HTTP gateway is added.

## Typed native output

The original parser checks the 4-byte little-endian message header, exact payload length and all declared record byte scopes. It decodes:

| Packet/data | Expected fields |
| --- | --- |
| Frame data | Signed frame number; named marker sets; other markers; rigid bodies; skeletons; trained assets; labeled markers; force-plate channels; device channels; native clock/parameter suffix |
| Model descriptions0–6 | Marker sets, rigid bodies, skeletons, force plates, devices, cameras and trained assets; unknown description types retain their bounded native body |
| Server information | Application/version fields; packed optional clock-frequency, data-port, multicast flag/address extension; future bytes remain opaque |
| Responses/logs | Native four-byte signed response codes, UTF8 response/message text and full original packets |
| Unknown packet IDs | Original payload and packet bytes without reinterpretation |

Every frame's eight count/byte-size sections are bounded independently. Rigid bodies retain native signed IDs, XYZ positions, xyzw quaternions, mean error, signed 16 parameters and the documented tracking-valid bit. Skeleton/asset identities and nesting remain intact. Labeled/asset markers retain original IDs, positions, size, parameters and **unscaled native residual**. No reference sample's display multiplication is applied. Marker IDs are not automatically split into presumed anatomical labels.

Analog force-plate/device records retain source ID, zero-based native channel order, independently sized `Float32Array` samples and finite masks. Empty channels stay empty. No concatenation, zero-fill, shared subframe grid, calibration application or sampling rate is inferred from the motion frame. A motion frame can carry delayed/batched analog samples; the vendor documents that they are not necessarily aligned with the motion frame. Explicit host channel bindings declare sensor meaning, not acquisition synchronization or physical units.

Model descriptions preserve UTF8 names, IDs, parent offsets and the **rotational offset quaternion added in 4.2**, marker positions/required labels/names, force-plate geometry and 12x12 calibration matrix, corners, type codes and channel names. Calibration is retained rather than applied. Description bodies have their own checked sizes; unknown types remain native byte views and do not terminate the whole collection. Nothing is silently cached or joined to later measurements. Advertised metadata and source flags do not establish physical tracking quality, calibration or clinical validity.

Server information accepts the checked264-byte common prefix and the packed15-byte `sSender_Server` extension when present. `connection.highResClockFrequency` stays exact BigInt; the uint16 data port, Boolean multicast declaration and four native address bytes remain explicit. Partial extensions fail; bytes after the checked extension remain `extra`. Those fields are data, not instructions to join a group or change a peer. A server's advertised SDK capability is not proof of the negotiated/current frame bitstream.

## Common workflow and native tools

Default getters are `getActivity()`, `getEvents()` and the configured sensor keys. Sensor bindings use exact `{kind:'device'|'force-plate',id,channel}` triples; duplicate configured triples within a metric reject. There is no discovery/name heuristic or automatic force/voltage/pressure conversion. Supported explicit keys: `emg`, `ecg`, `eeg`, `ppg`, `eda`, `pressure`, `temperature`, `accelerometer`, `gyroscope`, `magnetometer`, `power`, `respiration`. Literal bindings/`metrics` determine the available getter hints.

`getActivity()` returns the complete typed native frame, including all body/marker and analog collections. A sensor getter returns the matching native channel batches with exact IDs/order/samples/masks, frame number, native timestamp, clock ID and `unit:'native-unspecified'`. A missing channel is skipped rather than fabricated. Multiple getters consume successive packets; they are not a synchronized snapshot. Full native data always remains in the common result's `raw.packet`.

`getEvents()` returns the authoritative `HealthEventBatch` with the native frame counter as a device-frame clock and frame-number code. `data.events.raw` retains the full reading and `done:false`. This does not convert a potentially invalid native floating timestamp to a clinical/UTC event clock. Recording/models-changed bits remain on the native frame; no synthetic start/stop/trigger edges are invented.

`getProfile()` is **opt-in** through `metrics:['profile',...]` and requires model-description packets in the selected feed. The passive multicast path does not request those command-channel replies. A host/session/forwarder can deliver them explicitly. Readiness does not claim a model catalog is available. Native `.api.connection().read()` also exposes descriptions, server metadata, logs, responses and unknown packets without a common projection.

```js
import {
  connectNatNet,
  decodeNatNetDatagram,
} from 'health-codec/local/optitrack';

const packet = decodeNatNetDatagram(bytes, { profile: 'natnet-4.2' });
const connection = await connectNatNet({
  profile: 'natnet-4.2',
  source,
  openDatagrams: (signal) => openSelectedHostDatagramFeed(signal),
});
const native = await connection.read();
const report = await connection.close();
```

`.api` is the sole native-tools property. Common handles expose `.api.connection().read()`/`.stats()` and `.api.lastCloseResult`; Node adds `.api.udp().address()`/`.stats()`. All readers share the canonical exclusive feed cursor. Do not mix raw UDP reads, native reads and common streams concurrently. Returning a common iterator releases its reader; the owned socket/ring remains active until disconnect. No parser prefetch or background decoding runs while the consumer is idle.

## Clocks,version changes and bounds

Native double timestamps remain `natnet-native-timestamp-no-utc`, with an explicit host connection/device clock ID. Camera-mid-exposure, camera-data-received and transmit fields remain unsigned 64 BigInt ticks. Their frequency/domain must be established independently; no assumption equates them with Node's clock. Precision seconds/fraction remain unsigned 32 words, without assumed UTC epoch, presence, era, fractional scale or drift correction. Native timecode/subframe words remain separate. Common frame-event clocks use a separate `:frame` clock ID.

The parser checks a bitstream-change flag before projecting geometry. Standalone decoding returns `kind:'bitstream-change'` with native parameters/raw bytes. An owned connection rejects with `NatNetError('version',raw)` and closes, requiring explicit host verification/reconfiguration before restart. It does not guess a new layout, retry or automatically follow a server advertisement. Frame packets themselves do not encode the full NatNet version, so the profile is a required host declaration rather than a wire-authentication claim.

Native nonfinite floats and signed zero survive with per-record finite information/masks and exact original IEEE payload bytes. Quaternions are not normalized or converted. Native repeated/backwards/reset/wrapped frame/timestamp values remain unchanged. `completeness:'single-packet'` means the checked protocol packet was consumed exactly; it is not proof that no earlier frame or device sample was lost. UDP packet loss, reassembly beyond one datagram, resampling, anatomical solving and cross-device synchronization are outside this route.

Limits: datagram65,507 bytes; aggregate records/strings/channels/samples4,096 by default (maximum 32,768); per UTF8 string4,096 bytes (maximum 65,507). All counts, section sizes, description sizes, NUL boundaries and end tags are checked before delivery. There is one owned packet copy; raw descriptor/unknown views share that copy. Parsed containers/tuples are frozen. Owned raw/sample/mask arrays should be treated as read-only when shared. No full recording or vendor object graph is loaded.

The shared feed owns open/read deadlines (default 15 seconds, max 300 seconds), close acknowledgment (default 2 seconds, max 30 seconds), late-open cleanup and cross-vendor transport leases. The shared Node UDP ring defaults 256datagrams/1 MiB (max 4,096/16 MiB), with constant-time enqueue/dequeue. Overflow/oversize fails visibly and clears retained bytes; there is no silent eviction or claim of network backpressure. Closing a passive listener cannot stop Motive/cameras, so `nativeAcquisitionStopped:false` stays explicit. Native error messages contain codes rather than source names/samples.

The existing [acquisition-worker server](../../../docs/api/SERVER.md) runs this same factory for request/response or streaming application access. Real UDP/multicast, parsing and common reads can run in that worker while the existing authorization layer pins device/target-user access. Client setup cannot override the host's source, channel or transport selection. No new backend/server is bundled.

## Source audit and validation

Primary protocol guidance: [vendor NatNet documentation](https://docs.optitrack.com/developer-tools/natnet-sdk/natnet-4.5), [data types](https://docs.optitrack.com/developer-tools/natnet-sdk/natnet-data-types), and the vendor-authored4.2 headers/PacketClient/PythonClient files in [this pinned public sample snapshot](https://github.com/whoenig/NatNetSDKCrossplatform/tree/4218ed0668d8bba7d566dac5794f5ad16734a1c9). The repository's older README version/license summary does not replace the individual file headers; the audit uses their actual4.2 definitions. The Python sample contains an incomplete clock-suffix path and display conversions, so it is not used as a runtime or clock authority. Unsigned clocks and packed server metadata follow the C++ wire definitions.

The implementation and fixtures are original. Vendor source files were read only in development; no SDK code, headers, library, manual or vendor test recording is redistributed or required. The newer archive was not obtained in this audit; there is no4.5 claim. Exact reference blobs and implementation limitations are listed in [coverage](../../../evidence/coverage/optitrack-coverage.json).

Validation includes27 new tests, 18 independently generated Python struct vectors, all seven description kinds, eight frame sections, malformed/oversized/truncated packets, exact clocks/nonfinite data, leases, cancellation and version-change cleanup. Real loopback UDP and explicit loopback multicast are tested. Multicast acquisition/model/sensor data travel through the existing authenticated worker HTTP path with no optional backend. An actual browser module worker parses the vectors and runs typed common getters. Strict public positive/negative type examples and installed-package checks cover both entry points; focused shared-transport regressions run without the full suite.

Physical OptiTrack cameras, current Motive/firmware/profile/bitness behavior and sustained acquisition/platform acceptance remain untested. Other NatNet profiles, active unicast registration/version/keepalive/command transactions, discovery, large/fragmented packet variants, full native SDK calls, video and file exports require separate verified work.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · App-supplied data · Core · natNetDevice

`health-codec/local/optitrack` · [Type declarations](../../../dist/local/optitrack.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `natNetDevice(input)` | The driver to register as `sensor`. |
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
  input: Parameters<typeof natNetDevice>[0];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof natNetDevice>;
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
<summary>Your selected channels · Network feed · Node · natNetUdpDevice</summary>

`health-codec-node/optitrack` · [Type declarations](../../../../health-codec-node/src/optitrack.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `natNetUdpDevice(options)` | The driver to register as `sensor`. |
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
  options: Parameters<typeof natNetUdpDevice>[0];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof natNetUdpDevice>;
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
