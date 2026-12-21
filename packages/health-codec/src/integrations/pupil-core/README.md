# Pupil Labs Core

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/PUPIL-CORE.md) · [API reference and types](#api-reference-and-types)

**Receive gaze, pupil or camera messages by topic.** Start Pupil Capture and enable its remote interface. Select just the topics you need.

**External resources** · [Core network API](https://docs.pupil-labs.com/core/developer/network-api/) · [Developer guide](https://docs.pupil-labs.com/core/developer/)

<details>
<summary>Supported formats and testing limits</summary>

Remote/IPC controls, optional ZeroMQ and frame-conversion workers

Independent typed controls, pixels and worker transport. Actual Core hardware, runtime and throughput acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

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

For the Node ZeroMQ transport install zeromq@6.8.0 and enable the remote endpoint in Pupil Capture.

### Choose a reading · Live topic subscription · `pupilCoreDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/PUPIL-CORE.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `input` | The data or connection your app gives the driver. Include `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { pupilCoreDevice } from 'health-codec/local/pupil-core';

export async function runSensor({ mapping, input, metric, request }) {
  const sensor = pupilCoreDevice(mapping, input);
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

Select a topic. Gaze and pupil messages contain decoded fields. Image messages can include binary attachments. Keep the topic and clock.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('sendEvent', input)` |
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

[API reference and types for `pupilCoreDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `pupil-core`. [Full guide](../../../docs/motion/PUPIL-CORE.md). [Machine-readable routes](integration.json).

- native: Independent Remote/IPC controls,typed common handles and optional actual ZeroMQ worker transport implemented; physical Core acceptance pending. Sources: [client.ts](client.ts), [device.ts](device.ts), [../../../../health-codec-node/src/integrations/pupil-core/transport.mjs](../../../../health-codec-node/src/integrations/pupil-core/transport.mjs). Imports: `health-codec/local/pupil-core`, `health-codec-node/pupil-core`.
- codec: Bounded independent MessagePack and pupil/gaze/fixation/blink/surface/frame/annotation/log/notification schemas implemented; explicit gray/BGR/RGBA and optional JPEG image helpers preserve complete native bytes. Sources: [models.ts](models.ts), [codec.ts](codec.ts), [../../codecs/msgpack.ts](../../codecs/msgpack.ts). Imports: `health-codec/local/pupil-core`.

Common typed handle: [pupilCoreDevice](device.ts) from `health-codec/local/pupil-core`; full native tools use only `.api`.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.

- `media.ts`: bounded native layout/header inspection and raw byte conversion.
- `image-decoder.ts`: opt-in standard WebCodecs backend,resource/deadline/abort ownership.
- `image-worker.ts`: lazy reusable module worker,one in-flight job and explicit buffer transfer.

`yuv.ts` adds explicit TurboJPEG planar source profiles444/422/420/gray/440/411 and optional caller-selected full-range JPEG/BT.601 nearest RGBA. Native plane spans,padding and clocks remain owned;the same profile runs through direct/browser/Node image helpers. Unconfigured YUV/custom formats remain opaque;Node JPEG needs an explicit backend. No backend download or automatic publisher control.

<!-- generated driver guide -->

## Pupil Labs Core

Independent Core network client, MessagePack codec, typed native controls and common gaze/pupil/event/video handles. The optional Node driver uses ZeroMQ6 for actual REQ/REP and PUB/SUB sockets and works inside Node workers. This is separate from [Neon](../../../docs/motion/NEON.md); their coordinates, clocks and protocols differ.

55 focused main/ZeroMQ/worker/HTTP checks and a real browser module-worker image proof pass. Real Core/Capture/Service, physical cameras, calibration, recording persistence, platform permission behavior and sustained throughput remain unvalidated. No hardware/account entitlement is implied.

## Minimal setup

Install the optional peer on the **Node host**: `npm install zeromq@6.8.0`. The base `health-codec` package keeps zero runtime dependencies. The native transport can also accept an existing `zeromq` module through its `zmq` option; it does not load the binding until a connection is opened.

```js
import { createHealthApi } from 'health-codec/api';
import { pupilCoreDevice } from 'health-codec/local/pupil-core';
import { createPupilCoreNodeTransport } from 'health-codec-node/pupil-core';

const health = createHealthApi({
  eyes: pupilCoreDevice(
    { gaze: 'gaze', pupil: 'pupil', video: 'frame' },
    {
      source: {
        targetUserId: authorizedUserId,
        deviceId: selectedCoreInstanceId,
        connectionId: crypto.randomUUID(),
        transport: 'pupil-core-zmq',
      },
      openTransport: createPupilCoreNodeTransport({
        host: '127.0.0.1',
        port: 50020,
      }),
      authorize: () =>
        checkCurrentAccess(authorizedUserId, selectedCoreInstanceId),
    },
  ),
});

const eyes = await health.start('eyes', {});

try {
  const result = await eyes.getGaze();
  if (result.status === 'ok') await consume(result.data.gaze);
  const pupil = await eyes.getPupil();
} finally {
  await eyes.disconnect();
}
```

`authorizedUserId`, `selectedCoreInstanceId`, `checkCurrentAccess` and `consume` are host-owned business logic. `deviceId` identifies the explicitly selected **Core software instance**, not an authenticated hardware serial. Core Pupil Remote does not provide device authentication or TLS. The Node adapter pins an explicit IPv4/IPv6 address and port, and advertised IPC ports can only reuse that host. Use an authorized local network or secured gateway. No discovery, arbitrary server URLs, credential guessing or hardware-ID inference is included.

Enable **Pupil Remote** in Capture/Service. Pupil Remote defaults to 50020 but can use another configured port. Optional `expectedVersion` checks the exact reported software version; it is an additional setup check, not proof of identity. Setup only reads the version. It does not start recording, calibration, plugins, eye processes or reset the global clock.

One active common reader owns a handle. Getters open a selected subscription, read a native message and close that subscription. `stream('gaze')` retains it until return/disconnect. For simultaneous common gaze/pupil/video streams, use separate handles, or use the native client's multi-prefix stream and discriminate `message.kind`. Native controls remain available through **`eyes.api.connection().client`**. The native client supports concurrent independent readers, but its control REQ socket accepts only one in-flight request; a competing control call fails `busy` without a hidden queue.

| Explicit mapping | Getter | Concrete native payload |
| --- | --- | --- |
| `gaze: 'gaze'` | `getGaze()` | Normalized world coordinates, confidence, source pupil data and optional mono/binocular3D geometry |
| `pupil: 'pupil'` | `getPupil()` | Eye ID, detector method, confidence, image-space pixel diameter and optional3D mm diameter/ellipse/eye model |
| `video: 'frame'` | `getVideo()` | Width/height/index/format/Pupil timestamp plus separate binary attachments |
| `events: 'annotation'` | `getEvents()` | Native annotations and custom fields |
| `events: 'fixation'` or `'blink'` | `getEvents()` | The chosen native fixation or blink schema |
| `events: 'notification'`, `'log'` or `'surface'` | `getEvents()` | Selected notifications, Python logs or homography/surface-mapped observations |

Mappings select the exposed concrete getter types. `result.data.<metric>` has the selected message kind and editor hints. `result.raw` retains the native message union and complete multipart envelope. Native `.openStream(prefixes)`/`.subscribe(prefixes)` also allow custom topics and preserve unknown schemas. Prefix subscriptions are ZeroMQ byte prefixes: selecting `gaze` can also receive plugin-defined topics starting with that text. Common routes ignore nonmatching kinds with a256-consecutive-message cap and optional `onIgnored` callback; they do not relabel unrelated messages.

## Controls and plugin access

Use `connectPupilCore(options)` for a standalone client with the same transport/source/authorization settings. `client.call(method, input, {signal})` supplies nine typed Pupil Remote operations:

| Method | Wire command | Native result/input |
| --- | --- | --- |
| `version` | `v` | Version string |
| `getTime` | `t` | Pupil Time float seconds; original reply text retained |
| `getSubscriptionPort` | `SUB_PORT` | Validated port for receiving IPC data |
| `getPublicationPort` | `PUB_PORT` | Validated port for direct IPC publishing |
| `startRecording` | `R` or `R <name>` | Optional sessionName; replies do not establish recording persistence |
| `stopRecording` | `r` | Explicit global recording control |
| `startCalibration` | `C` | Explicit currently selected calibration control |
| `stopCalibration` | `c` | Explicit global calibration control |
| `setTime` | `T <seconds>` | Explicit global timebase reset; never used automatically |

Pupil **Service** does not support recording creation. A successful Remote reply is not a license/camera/calibration/recording completion claim. Watch relevant notifications and verify actual outputs. There is no automatic write retry: a timeout/abort after a request begins closes the owned transport because the lockstep REQ state can no longer be trusted. A write might already have reached Core; reconnect and inspect state before deciding to repeat it.

Additional typed tools:

- `notify(subject, fields)`: documented detector enabled/ROI/properties/broadcast fields, start/stop plugin, eye-process controls, recording/calibration and Service stop notifications. Detector properties require an explicit eye and plugin class. ROI ordering/integer shape is checked; actual device bounds belong to the detector.
- `notifyRaw(notification)`: explicit plugin-defined subjects/fields. `remote_notify` and positive `delay` choose the native remote/delayed topic prefix. Nothing is automatically enabled or broadcast.
- `forward(topic, data, attachments?)`: complete multipart message through Pupil Remote REQ/REP; compatible with notifications/custom plugin messages. The acknowledgement confirms forwarding, not downstream processing/persistence.
- `annotate({label,timestamp,duration,fields})`: annotation forwarding in native Pupil Time seconds. The `Annotation_Capture` plugin must be enabled for recording. Common `command('sendEvent', input)` calls the same method.
- `publish(topic, data, attachments?)`: optional direct high-rate PUB. Discovers/caches the publication port for this connection. Returns **`delivery: 'queued-unconfirmed'`**. Slow joiners, native HWM drops and fast close can lose messages; use forwarding for important low-rate control. Plugin completion is never inferred from a publish return.

Replies retain typed `data`, exact `sourceText`, owned raw frames, `receivedTimeMs` and `acknowledged: 'reply-only'`. `close()`/common stop release owned subscriptions/transports, not global Core recording/calibration. Common `lastStopResult` includes `forced` and `recordingMayContinue: true`.

## Data contracts, logs and clocks

Every IPC message retains `topic`, parsed native `data`, binary `attachments`, exact owned `raw` frames and host receipt time. Metadata and separate camera planes do not overwrite each other. Known data shapes are checked; unknown plugin fields and topic families survive unchanged. A metadata topic that disagrees with the actual first multipart frame is rejected.

- **Pupil:** right/left eye ID, detector method, confidence, normalized eye position and pixel diameter; optional2D ellipse, 3D circle/sphere, projected sphere, pupil diameter in mm and model parameters. Raw values are not clamped or converted.
- **Gaze:** normalized world position, source pupil `base_data`, monocular eye center/normal or binocular maps keyed0/1, gaze point in native 3D geometry. No Neon pixel-space substitution or Y-axis flip.
- **Fixations:** current source publishes `fixations`, uses `timestamp`, normalized position and duration **milliseconds**. Older docs show singular `fixation`, `start_timestamp` and separate x/y; both are retained as distinct optional fields. No synthetic renaming or substitution.
- **Blinks:** live source publishes `blinks` with onset/offset; offline `blink` intervals can include duration **seconds**. These are not fixation durations.
- **Surfaces:** native 3x3 homographies, gaze/fixations on surface, confidence, on-surface flags and original topic/timestamp references. Off-surface coordinates may exceed[0, 1] and are preserved.
- **Frames:** world or eye topic, dimensions/index/native timestamp/format and every extra binary frame. The native getter remains unchanged. Explicit helpers below inspect raw BGR/gray layouts, expand them to RGBA, or decode supported JPEG with the optional browser codec. Generic YUV/custom formats stay opaque. The publisher plugins determine available streams/formats; no automatic display or format change occurs.
- **Annotations/notifications/logs:** custom fields survive. Python logging `created` is separate from sensor Pupil Time; it is not used to timestamp gaze. Dynamic plugin subjects remain open native records.

Pupil Time is a **floating-point seconds** device/software clock, not UTC and not integer nanoseconds. Source cameras can free-run at different rates; base_data relationships survive. Receipt time is separate. This implementation does not set time automatically, fabricate samples, correct confidence, convert pupil units, interpolate missing messages or assert synchronized cameras. If a host needs wall-clock alignment, use an independently validated clock relation and retain its provenance. Recording `start_time_synced_s` and `start_time_system_s` are documented by Core but recording-file import/time alignment is not implemented here.

## Codec, worker and resource behavior

The independent MessagePack implementation supports all integer widths, float32/64 including NaN/infinity/-0, strings, binary, arrays, string-key maps and opaque extensions (including timestamp extension-1). Unsafe integer literals decode to bigint. Duplicate string keys, invalid UTF8, nonstring map keys, malformed/trailing values and unsafe outgoing integer Numbers fail explicitly. Maps use null prototypes; accessors/toJSON/cycles and shared memory are not accepted. Outgoing unpaired UTF16 surrogates are rejected instead of replaced.

`messagePackExtension(type, bytes)` creates an opaque extension. Plain objects with `extensionType`/`extensionData` keys remain ordinary maps; a private symbol distinguishes actual extensions. The shared [HTTP/socket wire](../../../docs/api/SERVER.md) preserves their public fields/bytes but drops that private symbol. Recreate an extension with the factory before re-encoding a received wire projection. Exact original multipart frames always survive. Nonstring-key MessagePack maps remain explicitly unsupported rather than coerced.

Defaults:10s total operation/read deadline, 2s cleanup deadline, 16 MiB aggregate message cap, 64 multipart frames, 32 prefixes, 32 nesting levels and 65536 decoded nodes. Configurable validated bounds are exposed in declarations. Getters keep one callback buffer; producer credit stops subsequent application reads/decoding until consumed. Complete frame bytes are counted with a1024-byte metadata allowance; this is not exact VM heap accounting. Source authorization is checked before/after requests and each pulled message. Failed/unconfirmed cleanup quarantines the client and leaves the lease unavailable for reuse. Host callbacks/drivers must cooperate to release actual resources; only worker termination can forcibly stop uncooperative code.

The Node driver pins an IP, uses linger0, receive HWM4 by default, send HWM1 for controls/PUB, per-frame native `maxMessageSize`, finite connect/handshake/send/receive timeouts and no automatic reconnect/replay. REQ correlation is enabled. Native libzmq queues are **message-count bounded**, not an aggregate byte quota: the native size cap applies per frame, while total bytes/frame count are checked after multipart receive. An oversized/many-part peer may allocate more native memory before the JS aggregate check; use a trusted local Core endpoint and smaller limits for nonvideo streams. PUB/SUB can silently drop at the native HWM; application backpressure does not stop Core's physical cameras or establish gap-free capture. No retransmission, retained history, frame sequence reconstruction or firmware throughput claim is made.

Keep the entire registry/client in a Node worker to move native I/O, parsing and host processing off the UI. Raw camera buffers can be transferred once; metadata/attachments share their owned buffers. [Existing worker-hosted server/gateway handlers](../../../docs/api/SERVER.md) make the same typed handles available to browsers over authenticated HTTP/socket routes with explicit remote command allowlists. **Direct browser ZeroMQ is not implemented**; the main client/codec accepts a host transport while Node owns actual ZeroMQ. No Pupil Cloud or Core recording-file reader, calibration algorithm or stimulation/therapy control is added.

## Explicit image pipeline

```js
import { createPupilCoreImageWorker } from 'health-codec/local/pupil-core';

// Works on a native handle or a browser's authenticated remote handle.
// One reusable worker; no worker or codec starts until a frame is requested.
const images = createPupilCoreImageWorker();

try {
  for await (const result of eyes.stream('video')) {
    if (result.status !== 'ok') continue;
    const image = await images.decode(result.data.video);
    await consumeRgba(image.data); // typed width,height,stride,pixels
    await retainNative(image.raw); // complete original multipart and metadata
  }
} finally {
  images.close();
}
```

The helpers use the existing `data/raw` payload and wire v1. `readPupilCoreImage(message)` inspects owned native bytes synchronously: tightly packed `gray` becomes `gray8`, tightly packed `bgr` becomes `bgr24`, supported JPEG stays encoded with checked header metadata, and unconfigured YUV/custom formats remain `opaque` with every attachment. An explicit YUV source profile enables the planar pipeline below. `pupilCoreImageToRgba(message)` expands raw gray/BGR and explicitly configured YUV without a backend. Prefer applying it in an existing acquisition worker when one already owns these frames, avoiding a second worker. The returned image always preserves native topic/index/Pupil timestamp; receipt time stays in `raw.receivedTimeMs`.

`createPupilCoreImageDecoder()` is the same explicit conversion coordinator in the current realm. It expands raw frames or uses the global WebCodecs `ImageDecoder` for JPEG only when requested. A host can inject a standard-compatible `ImageDecoder` implementation; nothing is installed automatically. Node lacks a built-in JPEG decoder, so its raw route works without dependencies and JPEG requires an explicitly supplied backend or browser. `createPupilCoreImageWorker()` supplies a reusable browser module worker, or accepts a host-owned `workerFactory` adapter. `startPupilCoreImageWorker(port)` is its shared runtime for explicit Node workers.

There is one in-flight decode and no application frame queue. A competing request rejects `busy`. Source messages are copied before transfer by default. `decode(message,{transferInput:true})` explicitly transfers and **detaches** complete owned raw buffers; shared memory, pooled Buffer subviews and partial ArrayBuffer views reject instead of exposing neighboring bytes. Native attachments may share the same owned buffers as `raw.raw`, so those original views are detached too. The returned `raw` owns complete received bytes again. Do not reuse transferred messages. No helper starts cameras, sets publishing format or creates a background subscription.

For an intentional global publisher change, use the typed native operation:

```js
await eyes.api
  .connection()
  .client.notify('frame_publishing.set_format', { format: 'bgr' });
// Other documented values: gray,jpeg,yuv. Observe later frame metadata;
// forwarding acknowledgement does not establish that every camera switched.
```

This is an explicit notification affecting Core's publisher, including other consumers. Setup and image decoding never send it automatically. A remote application's command policy still controls which operations it exposes.

Raw gray requires exactly `width*height` bytes and BGR exactly `width*height*3`, each in one attachment. Row padding, other scalar widths and extra planes reject for those formats; original native getters remain available. BGR expansion permutes channels, gray expansion replicates intensity, and alpha is 255. No gamma correction, row/axis flip, camera calibration or optical measurement is inferred. Generic `yuv` does not specify layout, chroma subsampling, range or matrix completely, so it requires an explicit source profile for interpretation.

JPEG supports8-bit baseline/progressive headers with 1 or 3 components and matching native dimensions. Byte/width/height/pixel/output caps are checked before opening the decoder, including duplicate pre-scan SOF rejection. This header check does not certify the compressed entropy stream or bound the browser codec's internal heap. WebCodecs validates/decodes the image; coded and display dimensions must still match. Requested color-space conversion is `none`; the browser's RGBA conversion is labeled `webcodecs-jpeg` and its reported source color metadata is retained. Decoder results can differ slightly across codec implementations. No source clock is replaced with the WebCodecs frame timestamp. Unsupported codecs, corrupt data, incomplete images or unexpected dimensions fail visibly. All native images/decoders are closed on success/failure/abort/deadline and late images are disposed without delivery.

Defaults are 16 MiB native multipart bytes, 8Mi pixels and 32 MiB RGBA output; maximums are 64 MiB/64Mi pixels/256 MiB. Width/height are at most 32768. Direct decoder timeout defaults 10s; worker startup-plus-decode timeout defaults 15s, both capped120s. Abort/deadline faults close the coordinator; create another after a fault. Worker cancellation/timeout terminates that isolated worker. Synchronous raw conversion cannot be interrupted in the same realm; its dimensions are bounded and the worker route isolates it. Library quotas bound its own buffers, not native libzmq/browser decoder allocations. Source camera loss/drop behavior is unchanged.

Development evidence: original Python/Pillow fixtures cover all 256 gray values, BGR channel permutations, baseline/progressive color JPEG and grayscale JPEG. Actual installed Edge156.0.4314.42 module-worker output matches raw pixels exactly and JPEG reference pixels within1 channel value. Reuse, explicit transfer, native byte/time retention and wire v1 are checked. A real Node worker tests raw conversion without an image backend; an actual authenticated HTTP worker proof is repeated after offline archive installation with no optional backends. Physical cameras, browser/mobile platforms beyond this run, sustained throughput and camera colorimetry remain separate acceptance work. The optional browser proof script requires host-installed Playwright and a browser; it never downloads either.

### Explicit YUV source profiles

Core's world/eye publishers forward a backend's `frame.yuv_buffer` under `format:'yuv'`. They do not publish the backend class, subsampling, strides, matrix, range or JPEG-decode status. The audited pyuvc MJPEG path obtains subsampling from the JPEG header and calls TurboJPEG's planar decompressor with 4-byte row alignment. It is **not packed YUYV**, and its row/edge padding is not universally `width*height*2`. File/HMD backends in the audited Core source have no native YUV buffer. NDSI has distinct MJPEG/H264 paths; the older audited MJPEG code also passes swapped dimensions to its buffer-size allocator. A backend name or generic `yuv` flag therefore cannot establish that every source/version follows one layout. The helper validates the explicit layout contract and exact byte length; it does not silently reproduce upstream allocation quirks.

Configure the profile from your selected source/JPEG subsampling evidence. Byte length cannot determine it:4×4 planar444 and 422 can both occupy48 bytes after row alignment. For an audited source producing planar422 JPEG YCbCr:

```js
const yuvProfile = {
  layout: 'turbojpeg-planar',
  subsampling: '422',
  rgba: {
    matrix: 'jpeg-bt601',
    range: 'full',
    chromaReconstruction: 'nearest',
  },
};
const images = createPupilCoreImageWorker({ yuvProfile });

try {
  const result = await images.decode(nativeFrame);
  consumeRgba(result.data.pixels, result.raw);
} finally {
  images.close();
}
```

The same `yuvProfile` option works with `readPupilCoreImage`, `pupilCoreImageToRgba` and `createPupilCoreImageDecoder`. It is validated/snapshotted at decoder/worker construction and carried to the worker as ordinary data. No publisher setting, source subscription, worker, backend download or device connection is started at construction. Omitting the profile keeps YUV opaque. Omit `rgba` within a profile to inspect native planes without asserting a display color policy; requesting RGBA then rejects `unsupported`. Unknown layout/subsampling/color fields reject explicitly. Other custom formats stay opaque even when a YUV profile is configured.

| `subsampling` | Horizontal chroma divisor | Vertical chroma divisor | Planes |
| --- | --- | --- | --- |
| `444` | 1 | 1 | Y, Cb, Cr |
| `422` | 2 | 1 | Y, Cb, Cr |
| `420` | 2 | 2 | Y, Cb, Cr |
| `gray` | 1 | 1 | Y |
| `440` | 1 | 2 | Y, Cb, Cr |
| `411` | 4 | 1 | Y, Cb, Cr |

Inspection returns `data.format:'yuv-planar8'`, `profile` and the typed `planes` tuple. Each plane has `channel`, `offset` relative to the native attachment, `stride`, `width/height` for visible samples, `codedWidth/codedHeight` for padded samples, and `bytes` containing its original padded span. These are views into the **owned snapshot** of the single native attachment; no per-plane repacking or copy is required. Luma sample dimensions round up to the horizontal/vertical subsampling factors; chroma divides those padded dimensions. Each plane's row stride then rounds up to a multiple of 4. Plane order is Y, Cb, Cr. Exactly the resulting total byte count and one attachment are required. Short/extra data or extra attachments reject. Padding is retained as source evidence and never treated as visible pixels; its values are unspecified. Original `raw.data.format` remains `yuv` and all source metadata/multipart bytes remain unchanged.

The optional display projection is `conversion:'yuv-jpeg-bt601-nearest'` with the explicit `yuvProfile` attached. It uses full-range JPEG/BT.601 YCbCr coefficients, centered Cb/Cr128, nearest sample replication, 16-bit fixed-point rounding, saturation to 8-bit RGB and alpha255. It processes visible pixels only and does no rescale, gamma transform, axis flip or camera calibration. This is an explicit **caller-selected display policy**, not proof of source colorimetry. Limited-range video, BT.709/2020, NV12/packed/high-bit-depth layouts and fancy chroma interpolation are not silently substituted. The nearest display result need not equal TurboJPEG's fancy interpolation. Native YUV remains available for other processing without this projection.

Color conversion uses lazy3 KiB lookup tables and a single RGBA allocation; grayscale bypasses the tables. Chroma row offsets and power-of-two sampling shifts are reused without per-pixel floating matrix multiplication. Existing input/pixel/output caps, one-in-flight credit, explicit buffer transfer, abort/deadline and worker shutdown rules apply. An existing acquisition worker can call the direct helper to avoid another worker hop. Color policy and source profile do not alter Pupil clocks or imply alignment to any other device.

Validation adds 8 focused codec checks plus a real reusable Node-worker check covering all 6 profiles and copy/transfer ownership.42 original Python-stdlib/Fraction vectors cover1×1, odd/padded dimensions, the TurboJPEG35×35 example, all 256 luma values and distinguishable chroma/padding. Display values agree with independent exact rational BT.601 equations within1 channel level; alpha and native bytes are exact. Actual Edge module workers process all 42 vectors through the shipped worker, while preserving the existing raw/JPEG proof. An authenticated HTTP worker proof now also carries original padded YUV through a typed common device handle and converts it after receipt.64 focused checks, strict public consumers and package boundaries pass; the full suite is not rerun. Physical cameras, selected source/version configuration, upstream decode validity, colorimetry, mobile behavior and sustained throughput remain acceptance work.

Plane rules are checked against the official [TurboJPEG format notes](https://github.com/libjpeg-turbo/libjpeg-turbo/blob/3.1.2/src/turbojpeg.h) and [buffer/plane definitions](https://github.com/libjpeg-turbo/libjpeg-turbo/blob/3.1.2/src/turbojpeg.c). Backend forwarding is audited at Core7a3cd9e, pyuvc4550664 and pyndsi5fb48ff; conversion coefficients are cross-checked with [libjpeg-turbo's JPEG color definitions](https://github.com/libjpeg-turbo/libjpeg-turbo/blob/3.1.2/src/jdcolor.c). Exact paths, commit hashes and source/fixture SHA256 values are in [pupil-core-coverage.json](../../../evidence/coverage/pupil-core-coverage.json). No upstream runtime or binary is bundled.

## Validation and sources

The tests include80 independently Python-encoded MessagePack vectors across scalar/container/extension boundaries, 12 original synthetic native message vectors, all 256 initial format tags, known-schema errors, exclusive ownership, revoked access, deadlines, delayed/remote notifications and forced cleanup. Actual ZeroMQ6.8.0 tests exercise REQ/REP, XPUB/SUB, camera attachments, abort, maximum message size, no write replay and a real Node worker/common getters with transferred buffers. Public main/Node TypeScript consumers check field hints and invalid getter/input rejection. The full repository suite is not rerun.

Pinned official source hashes are in [pupil-core-coverage.json](../../../evidence/coverage/pupil-core-coverage.json). Source was used to audit protocol facts; no vendor runtime implementation is bundled.

- [Core network API](https://docs.pupil-labs.com/core/developer/network-api/) and [data conventions](https://docs.pupil-labs.com/core/developer/).
- [Pupil source](https://github.com/pupil-labs/pupil) at 7a3cd9e8d2e54ac123ab0ed292d741732db899a2; [official helpers](https://github.com/pupil-labs/pupil-helpers) at 21dee56f9d1f2736f7e1f139825a3e12561ad272.
- [MessagePack specification](https://github.com/msgpack/msgpack/blob/master/spec.md), [ZeroMQ Node binding](https://github.com/zeromq/zeromq.js).

The live source returns `Message forwarded.` for multipart forwarding; older docs describe `Notification received`. Both acknowledgement forms are accepted and preserved. Public docs also differ from current source in fixation/blink topics and fields; the implementation retains those variants explicitly. Physical/current application acceptance remains a separate gate.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Live topic subscription · Core · pupilCoreDevice

`health-codec/local/pupil-core` · [Type declarations](../../../dist/local/pupil-core.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `pupilCoreDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('sendEvent', input)` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `start`, `stop`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof pupilCoreDevice>[0];
  input: Parameters<typeof pupilCoreDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof pupilCoreDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
