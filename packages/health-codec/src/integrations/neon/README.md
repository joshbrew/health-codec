# Pupil Labs Neon

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/NEON.md) · [API reference and types](#api-reference-and-types)

**Collect gaze, head movement and camera data.** Connect to the Neon companion on the network and choose the streams you need.

**External resources** · [Neon real-time API](https://docs.pupil-labs.com/neon/real-time-api/)

<details>
<summary>Supported formats and testing limits</summary>

Pupil Neon HTTP/WS, RTSP UDP/WS, gaze/IMU and media units

Independent packet/parser/gateway and worker workflow. Physical firmware, camera/media timing and throughput acceptance pending.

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

The optional Node status socket uses ws@8.22.0. The data socket can use a native WebSocket.

### Choose a reading · Network feed · `neonDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/NEON.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `options` | Settings for this driver. Include `expectedDeviceId`, `origin`. |
| `setup` | The connection settings your network reader needs to reach the sender. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { neonDevice } from 'health-codec/local/neon';

export async function runSensor({ mapping, options, setup, metric, request }) {
  const sensor = neonDevice(mapping, options);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select a sensor feed. Each batch identifies the sensor and contains readings. Use different handlers for gaze, IMU and encoded media.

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

[API reference and types for `neonDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `neon`. [Full guide](../../../docs/motion/NEON.md). [Machine-readable routes](integration.json).

- native: Independent HTTP/status WS,RTSP UDP/time echo and common worker handles implemented; browser-native WebSocket data tunnel implemented;physical Neon acceptance pending. Sources: [http.ts](http.ts), [watch-status.ts](watch-status.ts), [session.ts](session.ts), [device.ts](device.ts), [../../../../health-codec-node/src/integrations/neon/rtsp.mjs](../../../../health-codec-node/src/integrations/neon/rtsp.mjs), [../../../../health-codec-node/src/integrations/neon/status.mjs](../../../../health-codec-node/src/integrations/neon/status.mjs), [../../../../health-codec-node/src/integrations/neon/time-echo.mjs](../../../../health-codec-node/src/integrations/neon/time-echo.mjs). Imports: `health-codec/local/neon`, `health-codec-node/neon`.
- codec: Six native gaze variants,eye events,IMU protobuf,RTP/RTCP,exact clocks and SDP implemented; encoded media with explicit bounded H264 NAL reassembly. Sources: [models.ts](models.ts), [codec.ts](codec.ts), [json.ts](json.ts), [sdp.ts](sdp.ts), [time-echo.ts](time-echo.ts). Imports: `health-codec/local/neon`.

Common typed handle: [neonDevice](device.ts) from `health-codec/local/neon`; full native tools use only `.api`.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.

- `h264.ts`: RFC6184 mode0/1 configuration,single/STAP-A/FU-A NAL reassembly,owned native packet/clock evidence and explicit AnnexB.

The separate `h264-headers.ts` and `h264-access-units.ts` implement bounded progressive AVC picture boundaries,SPS/PPS/slice prefixes,IDR recovery and owned raw clocks. NAL completion alone does not establish a picture. `video-decoder.ts` adds explicit optional host WebCodecs streaming RGBA,bounded prediction/consumer credit and lifecycle cleanup. `aac-config.ts`/`aac.ts` add explicit negotiated AAC-LC/hbr audio units,exact raw clocks and bounded aggregation/fragments. `audio-decoder.ts` adds opt-in host WebCodecs PCM with explicit sample-range provenance,priming visibility and bounded credit/lifecycle. `rtsp-interleaved.ts` is the one bounded RTSP framing parser shared by WebSocket and Node UDP control. `websocket-stream.ts` supplies explicit native browser/Node WebSocket acquisition with host/session/channel pins and confirmed cleanup. Physical/current firmware acceptance remains separate;no production backend is installed.

<!-- generated driver guide -->

## Pupil Labs Neon

Independent local HTTP/status-WebSocket, RTP codecs and typed common handles, with browser-native WebSocket RTSP acquisition. The optional Node driver supplies RTSP control plus UDP RTP/RTCP acquisition and time echo; it works in Node workers. No vendor runtime, cloud account or API key is required. Construction/imports do not open connections.

This is **Neon**, separate from the implemented [Core ZeroMQ and image pipeline](../../../docs/motion/PUPIL-CORE.md). Pupil Invisible has overlapping upstream APIs but is not declared compatible without its own audit. Real Neon Companion/glasses, sustained throughput and browser/mobile acceptance remain untested.

## A small common workflow

```js
import { createHealthApi } from 'health-codec/api';
import { neonDevice } from 'health-codec/local/neon';
import { createNeonNodeStreamFactory } from 'health-codec-node/neon';

const health = createHealthApi({
  eyes: neonDevice(
    { gaze: 'gaze', pupil: 'gaze', events: 'eye_events' },
    {
      origin: 'http://neon.local:8080', // explicitly selected Companion origin
      expectedDeviceId: selectedPhoneId,
      source: {
        targetUserId: authorizedUserId,
        deviceId: selectedPhoneId,
        connectionId: crypto.randomUUID(),
        transport: 'neon-network',
      },
      openStream: createNeonNodeStreamFactory({ host: 'neon.local' }),
      authorize: () =>
        checkCurrentAccess(authorizedUserId, selectedPhoneId),
      batchPackets: 8,
    },
  ),
});

const eyes = await health.start('eyes', {});

try {
  const result = await eyes.getGaze();
  if (result.status === 'ok') {
    await save(result.data.gaze); // native typed batch; result.raw retains it too
  }
  await eyes.command('sendEvent', { name: 'stimulus' });
} finally {
  await eyes.disconnect();
}
```

`selectedPhoneId`, `authorizedUserId`, `checkCurrentAccess` and `save` belong to the host application. Obtain the phone identity from a trusted local setup step; supplying an expected ID is identity binding, **not cryptographic device authentication**. Use an authorized local network or secured host gateway. Do not expose unauthenticated Companion controls publicly.

Each handle owns **one active sensor stream**. A getter starts the selected sensor, consumes a batch and closes that owned RTSP stream. `stream('gaze')` keeps it open until the iterator returns. Use separate handles/connections for simultaneous gaze, IMU and camera streams; do not run concurrent getters on one handle. Releasing a stream does **not** stop a Companion recording. `eyes.api.lastStopResult` reports `forced`, `portClosed` and `recordingMayContinue: true`.

The mapping controls the concrete TypeScript getters and sample types:

| Mapping | Familiar getter | Native contents |
| --- | --- | --- |
| `gaze: 'gaze'` | `getGaze()` | All six gaze wire variants |
| `pupil: 'gaze'` | `getPupil()` | Same native gaze union; pupil diameters only in eye-state variants |
| `accelerometer: 'imu'` | `getAccelerometer()` | IMU packet with optional acceleration, gyro and quaternion fields |
| `events: 'eye_events'` | `getEvents()` | Saccade, fixation, onset, blink, keepalive or unknown native event |
| `video: 'world'` or `'eyes'` | `getVideo()` | **Encoded RTP packets**, SDP, payload type, encoding and fmtp |
| `audio: 'audio'` | `getAudio()` | **Encoded RTP packets**, not decoded PCM |

Metric mapping is explicit, so apps can register the subset they support. `result.data.<metric>` and `result.raw` retain readings, source identity, stream descriptor and packet bytes. No fabricated normalized coordinates, derived physiology or unedited-response replacement is introduced. Discriminating `sample.format` reveals each gaze variant's exact fields in editor hints. Full native controls use the canonical `.api` property.

## Native tools and expected responses

`eyes.api.connection().client` or standalone `createNeonClient(options)` exposes `call(method, input, {signal})`, `getStatus()`, `watchStatus()` and `close()`.

| Native method | HTTP | Typed input/result |
| --- | --- | --- |
| `status` | GET `/api/status` | Native Phone/Hardware/Sensor/Recording/NetworkDevice/Event components; future components retained |
| `startRecording` | POST `/api/recording:start` | No input; recording ID |
| `stopRecording` | POST `/api/recording:stop_and_save` | No input; recording ID and optional native duration |
| `cancelRecording` | POST `/api/recording:cancel` | No input; recording ID |
| `sendEvent` | POST `/api/event` | Name and optional nonnegative signed-int64 **bigint nanoseconds**; native event/recording ID |
| `getTemplate` | GET `/api/template_def` | Native template/question/widget metadata |
| `getTemplateData` | GET `/api/template_data` | Question IDs mapped to string arrays |
| `setTemplateData` | POST `/api/template_data` | String arrays per question; no guessed scalar conversion |
| `getCameraControl` | GET `/api/camera_control` | Selected world control; integer limits or allowed enum values |
| `setCameraControl` | POST `/api/camera_control` | Explicit world control query parameters; native message/optional result |
| `getCalibration` | GET `/calibration.bin` | Exact binary calibration bytes; no invented JSON schema |

Camera controls are `ae_mode`, `man_exp`, `gain`, `brightness`, `contrast`, `gamma`. Exposure is microseconds. Read actual device limits before setting values. Camera set may return a message without a result. Native methods have dedicated TypeScript input/output contracts; arbitrary extra fields survive in native JSON models.

HTTP responses retain `data`, `sourceText` when JSON, `rawBytes` and `receivedTimeMs`. The independent bounded JSON parser preserves unsafe integer **literals** as bigint, duplicate keys are rejected, and known integer timestamp/duration fields reject unsafe Numbers, including rounded exponential representations. Original lexical JSON always survives. Outgoing bigint values are numeric literals, not strings. Accessors/toJSON are not executed by serialization.

Every native operation checks current host authorization and verifies the pinned Phone ID before sending its operation. Status responses are also checked. There are no automatic retries of recording/event writes. Aborting a request cannot undo a write already received by the phone. `watchStatus()` uses one same-origin `/api/status` WebSocket, bounded ordered messages, preserved lexical payloads and per-message authorization. It closes on identity change/overflow and does not automatically reconnect.

```js
import { createNeonClient } from 'health-codec/local/neon';
import {
  openNeonStatusSocket,
  measureNeonTimeOffset,
} from 'health-codec-node/neon';

const client = createNeonClient({ origin, expectedDeviceId, authorize });

try {
  const native = await client.getStatus();
  for await (const update of client.watchStatus({
    socketFactory: openNeonStatusSocket,
  })) {
    await consume(update); // break/return releases the socket
  }
} finally {
  client.close();
}
// Optional explicit measurement: select time_echo_port from the pinned Phone status.
const clock = await measureNeonTimeOffset({
  host: selectedPhoneIp,
  port: selectedEchoPort,
});
```

In browsers, omit `socketFactory` to use the browser WebSocket. HTTP may require CORS and local-network permission, and an HTTPS app may block an HTTP/ws Companion. Use the existing [hosted HTTP/socket API](../../../docs/api/SERVER.md) when needed. Origin/DNS identity checks do not replace TLS or network authorization. No mDNS discovery/scanning is implemented: `neon.local` uses ordinary host DNS resolution. The documented discovery service is `_http._tcp.local.` with `PI monitor:` names; it is not needed by this explicit selection API.

## Native data and clocks

`decodeNeonGaze` accepts exactly the published 9, 17, 25, 65, 89 and 105-byte layouts. The 17-byte variant contains **left/right monocular** coordinates, not binocular coordinates. `worn` is true only for byte 255; `wornByte` retains the original value. Gaze is in scene-camera pixels, pupil diameters in mm. Native geometry/axis/eyelid values retain published names without guessed conversions. IEEE NaN/infinity remain native values rather than invented valid positions.

`decodeNeonEyeEvent` retains native signed-int64 nanoseconds, all ten saccade/fixation scalar fields, onset/blink intervals and keepalives. Unknown event types retain raw bytes. Velocity field units are not silently reinterpreted; the vendor source labels them pixels/degree.

`decodeNeonImu` independently reads the published generated protobuf descriptor: `tsNs`, `accelData`, `gyroData`, `rotVecData`. Acceleration is m/s² and gyro is deg/s according to the realtime SDK. Missing scalar fields remain absent, repeated singular submessages merge, unknown encoded fields survive, and malformed wire types/groups fail explicitly. The generated descriptor and SDK use `rotVecData`; a repository test proto calls that same field `quaternionData`. The implementation follows the actual generated descriptor. IMU `tsNs` and RTP-derived `timestampUnixNs` are separate clock evidence.

Every stream retains its SDP-derived clock rate and payload type. Incoming matching RTCP sender reports anchor RTP to NTP. Nanosecond conversion uses exact bigint rational arithmetic with signed 32 RTP deltas and floor rounding. Samples before a valid anchor, or after its configured expiry, have `timestampUnixNs: undefined`; receipt time is not substituted. NTP era is explicit (default 0, valid for 1900–2036; select1 after rollover). RTP gaps, duplicates and reordering remain visible with raw packets; no interpolation/retransmission is claimed.

The optional time-echo client preserves uint64 millisecond values and exact half-millisecond offset fractions. It does not automatically change device clocks or adjust stream timestamps. Network asymmetry and OS clock precision still limit the measurement.

## Transport, limits and worker use

The Node factory negotiates RTSP1 DESCRIBE/SETUP/PLAY, SDP media selection, owned even/odd UDP RTP/RTCP ports, OPTIONS keepalive and bounded TEARDOWN. Advertised stream IPs must resolve to the explicitly selected host; control URLs cannot move to another host. Negotiated server ports are checked where supplied. There is no fallback to a different phone/transport. TCP and UDP close confirmation feeds the stop report; failed cleanup quarantines the common session rather than reusing an unconfirmed source.

The UDP receiver has no outgoing RTCP receiver reports, retransmission, NAT traversal, SRTP, RTSP authentication or direct interleaved TCP media. The separate browser-native WebSocket source below provides negotiated interleaved media through the existing stream-port contract. World/eyes/audio retain encoded packets and complete SDP/fmtp. Explicit helpers reconstruct H264/AAC and optionally decode RGBA/PCM; playback remains application owned. Status and data WebSockets are separate connections.

Default main bounds: eight packets/batch, 262144 estimated retained bytes/batch, 15s stream start/batch deadline, 256 consecutive RTCP control packets/batch, 30s maximum clock-anchor age, 2s close deadline. Defaults are configurable within validated limits. Callback credit stops subsequent pulls/decoding until the consumer returns; the host transport queue remains bounded and reports overflow visibly. Retained-byte accounting includes packet bytes plus a conservative1024-byte sample allowance, not measured VM heap overhead. One port can be leased by only one session. Host `authorize` is checked before each emitted batch; it is also deadline bounded. An uncooperative injected host callback/driver cannot be forcibly terminated in the same JS realm; isolate it in a worker when required.

HTTP defaults to a10s total deadline and 1 MiB response cap; JSON uses 32 nesting levels and 65536 nodes. The Node status WebSocket caps frames at 262144 bytes, disables compression/redirects and verifies TLS normally for wss. Node UDP/control queue defaults and exact option ranges are documented in the [driver source](../../../../health-codec-node/src/integrations/neon/rtsp.mjs); no ports open at import/factory construction.

Run the whole registry/acquisition in a Node worker to move HTTP, RTSP, decoding and downstream processing off the UI/main thread. [Existing server/gateway handlers](../../../docs/api/SERVER.md) support shared result/command envelopes and explicit remote command allowlists. Bigint timestamps and typed buffers use the existing [wire encoding](../../../docs/api/SERVER.md). No native SDK binaries are added; explicitly install the optional `ws@8.22.0` peer for the Node status socket. HTTP/RTSP/UDP do not load it.

## Evidence and remaining acceptance

107 focused core/HTTP/status/common/RTSP/H264 checks and a real browser H264 codec proof pass. Fixtures are original synthetic samples, independently generated with Python struct layouts and Google's protobuf runtime: all six gaze formats, six event types, the actual published IMU descriptor and 128 Python Fraction clock vectors. Fragmented RTSP/time echo, SDP/CSeq/transport checks, bounded queues, source ownership/revocation, actual transfer-list worker output and TEARDOWN are exercised. Strict main/Node public consumers cover variant narrowing and invalid input/getter rejection. The full repository test suite is not rerun.

These checks do not validate real Neon firmware, camera bandwidth, source time accuracy, physical sensors, current Companion tunnel compatibility, calibration geometry or browser/mobile permission behavior. No Pupil Cloud history/upload or recording-file reader is implemented here.

## Browser WebSocket acquisition

`createNeonWebSocketStreamFactory` provides independent browser-native RTSP1/RTP/RTCP acquisition from the pinned public monitor contract. It fits the existing `neonDevice`/`connectNeon` handles; select `connectionType:'WEBSOCKET'` explicitly. Browser workers and Node 22's native WebSocket need no third-party source backend. No media decoder, Axis/Pupil SDK, network connection or worker is loaded at factory construction.

```js
import { createHealthApi } from 'health-codec/api';
import {
  neonDevice,
  createNeonWebSocketStreamFactory,
} from 'health-codec/local/neon';

const health = createHealthApi({
  eyes: neonDevice(
    { gaze: 'gaze' },
    {
      origin: selectedCompanionOrigin,
      expectedDeviceId: selectedPhoneId,
      source: {
        targetUserId: authorizedUserId,
        deviceId: selectedPhoneId,
        connectionId: crypto.randomUUID(),
        transport: 'websocket-rtsp',
      },
      connectionType: 'WEBSOCKET',
      openStream: createNeonWebSocketStreamFactory({
        host: selectedSensorHost,
      }),
      authorize: () =>
        checkCurrentAccess(authorizedUserId, selectedPhoneId),
      batchPackets: 1,
    },
  ),
});

const eyes = await health.start('eyes', {});

try {
  for await (const result of eyes.stream('gaze')) {
    if (result.status === 'ok')
      await consumeGaze(result.data.gaze, result.raw);
  }
} finally {
  await eyes.disconnect();
}
```

Use streaming for sustained acquisition:an individual getter opens and stops its owned source. The same factory supports explicitly mapped `video:'world'`, `audio:'audio'`, `accelerometer:'imu'`, pupil/gaze and events through negotiated SDP. One common handle still owns one active sensor; use separate handles for simultaneous sensors. `.api.connection().client` remains the native HTTP/status tools. Startup verifies the selected phone/status and host authorization; authorization is checked again before each emitted batch. The standalone transport factory does not authenticate a phone or grant access.

The factory requires an exact selected sensor host/IP. It compares canonical hostnames/IP literals, including IPv6; it does not resolve a browser DNS alias to an advertised IP or switch hosts. The sensor must be connected and tagged `WEBSOCKET`. Its advertised `params` supplies the RTSP query, without inventing query variants. The data connection is the selected host/port's root `ws://…/` with required `binary` subprotocol; `secure:true` explicitly chooses `wss` with no plaintext fallback. A sensor advertising `wss` requires that choice. RTSP targets remain separate `rtsp://same-host:same-port/…` URIs inside the tunnel. The status socket remains `/api/status` and does not use this data framing.

The adapter sends binary `OPTIONS`, `DESCRIBE`, `SETUP` and `PLAY`. `SETUP` requests `RTP/AVP/TCP;unicast;interleaved=0-1`. A returned pair of distinct0–255 channels is used exactly, including nonconsecutive channels; RTP/RTCP are not guessed by parity. If a valid TCP/unicast response omits the echoed pair, the explicitly requested0–1 remains binding. Unknown channels, UDP/multicast/record-mode transport, invalid/changed session IDs and unmatched CSeq fail visibly. One RTSP request is outstanding at a time. Legal leading zeros in decimal values are accepted; native text survives raw/header fields. SDP selection uses the sensor or explicit `payloadType`; ambiguous tracks reject. `Content-Base` and media/aggregate control URLs must retain the selected RTSP host/port and contain no credentials/fragments. No redirect, token lookup, discovery, write replay or automatic reconnect is attempted.

RTSP control and media share a bounded incremental byte parser; WebSocket message boundaries have no RTSP framing meaning. It accepts fragmented/coalesced ASCII RTSP1 responses and standard dollar/channel/uint16BE-length records, including media adjacent to a PLAY reply. Folded/duplicate headers, invalid lengths, server requests and text/Blob WebSocket messages reject. `binaryType:'arraybuffer'` is set before data arrives. Complete source RTP/RTCP bytes feed the existing session unchanged, so codec metadata, SSRC/sequence diagnostics, bigint RTCP time and pre-anchor undefined UTC use the same code as UDP. Audio/video stay encoded until an explicit media helper is requested.

`createNeonRtspInterleavedDecoder` exposes this parser for other owned byte pipelines. `push(Uint8Array)` snapshots arbitrary chunks and yields typed `response`/`interleaved` records. Responses contain status, case-folded header names/trimmed values, body and exact complete raw bytes; media contains channel, packet bytes and complete framing bytes. `finish()` rejects a truncated final record; `close()` releases quietly. Header bytes are scanned once and pending body chunks copied once on completion, without repeatedly concatenating buffers. Node UDP control now uses this same parser and still rejects incoming interleaved media:one framing implementation, no implicit transport fallback.

| Transport/parser budget | Default | Maximum |
| --- | --- | --- |
| Retained input chunk bytes | 1 MiB | 8 MiB |
| Reusable ASCII header scratch | 32 KiB | 64 KiB |
| RTSP response body | 256 KiB | 1 MiB |
| Interleaved packet bytes | 65535 | 65535(16-bit framing) |
| Chunks contributing to an incomplete record | 1024 | 65536 |
| Records emitted per push/message | 256 | 4096 |
| Queued RTP/RTCP packets | 128 | 4096 |
| Queued packet bytes/allowance | 1 MiB | 64 MiB |
| Socket bufferedAmount plus outgoing request | 64 KiB | 1 MiB |
| Whole startup, each RTSP request, and whole incomplete-record age | 10s | 120s |
| TEARDOWN plus native-close confirmation | 2s | 30s |

Input chunks are charged for their entire allocation until consumed, including prefixes of partially retained chunks. Header scratch is separate. Completed records are bounded owned copies; queued media includes packet bytes, 4framing bytes and 128 bytes metadata allowance. These are library retention limits, not exact native WebSocket/VM heap measurements. A browser allocates incoming messages before JS can inspect them. Arrival cannot be paused by consumer credit:when the session stops pulling, the transport queue fills and overflow fails `capacity`, without silently dropping packets. Configure packet, byte and per-message limits together. Direct `read()` is exclusive with no caller queue; the session's batch deadline still applies.

Incomplete-record age starts at its first chunk and never renews on slow fragments. Keepalive defaults to `OPTIONS` at half the negotiated session lifetime (default 60s), capped30s and never overlapping another request; `keepAlive:false` is explicit. It stops with the owned stream. Lifetime cancellation wakes pending startup/reads. `close()` immediately stops reads, awaits an outstanding request within its total budget, attempts one `TEARDOWN`, and closes the native socket. It reports `{forced:false}` only after both acknowledgement and native close are confirmed. Failure, abort or unconfirmed cleanup reports forced; the common connection's quarantine rules apply. Timers, buffers and listeners are released, and late events cannot restart acquisition. Global recording/camera settings are not changed.

An optional `socketFactory(url,'binary')` accepts a fresh connecting standard-compatible socket. Shared/open sockets are rejected without closing another owner. Missing native support and constructor/send failures are sanitized; no polyfill/package is fetched. `NeonWebSocketStreamPort.stats()` exposes packet/byte/parser/request counters. Run HTTP/parsing/downstream work in an acquisition/module worker where appropriate. The same handle also runs in the existing Node worker/authenticated HTTP server. The gateway's optional WebSocket **server** is a separate opt-in backend; native WebSocket source acquisition does not require it.

Validation adds 19 parser/fake-host checks, 10 actual local WebSocket checks and an acquisition-worker/authenticated HTTP proof. Coverage includes every byte cut, one-byte messages, real WebSocket frame fragmentation with ping, control/media coalescence, nonconsecutive channels, revoked access, pre-anchor clocks, original AAC at its8 kHz rate and native header-only video transport. With existing Neon/AAC/UDP checks, 98 focused tests and strict main/Node consumers pass; the full suite is not rerun. A real installed Edge module worker runs the shipped factory/common handle, returns byte-exact gaze RTP and exact bigint SR timing, and confirms TEARDOWN. The original test peer uses Node builtins only; no WebSocket library or vendor backend is needed by the proof.

Protocol facts follow [RTSP1 interleaving](https://www.rfc-editor.org/rfc/rfc2326.html#section-10.12), [WebSocket framing](https://www.rfc-editor.org/rfc/rfc6455.html) and the pinned public monitor/library in [tunnel-audit.json](tunnel-audit.json). This establishes transport acceptance against that contract and synthetic peers. Physical/current Neon Companion, all sensor query variants, real throughput, TLS endpoints and mobile permission/CORS/mixed-content behavior remain acceptance gates. The adapter does not bypass browser policy or provision TLS. Use the existing host gateway where direct access is not permitted.

## Explicit H264 NAL pipeline

```js
import {
  createNeonH264Depacketizer,
  neonH264AnnexB,
} from 'health-codec/local/neon';

// eyes is an existing neonDevice handle mapped with video:'world' or 'eyes'.
// Keep one stream open: individual getVideo() calls stop their owned RTP source.
let media;

try {
  for await (const result of eyes.stream('video')) {
    if (result.status !== 'ok') continue;
    for (const reading of result.data.video.readings) {
      media ??= createNeonH264Depacketizer({
        source: reading.source,
        descriptor: reading.descriptor,
      });
      for (const event of media.push(reading)) {
        if (event.data.kind === 'nal-units')
          await consumeNals(neonH264AnnexB(event.data.units), event.raw);
        else await recordDiscard(event.data, event.raw);
      }
    }
  }
  if (media)
    for (const event of media.finish())
      await recordDiscard(event.data, event.raw);
} finally {
  media?.close();
  await eyes.disconnect();
}
```

This is a typed pure codec on the existing native readings, with the same `data/raw` payload and wire v1. It does not create sockets, stop/start a camera, change the getter's native shape or install a backend. Apply it in an existing acquisition/server worker to keep parsing off the UI; a browser receiving the same authenticated native readings can use it too. `.api.connection().client` remains the native controls tree.

`parseNeonH264Configuration(descriptor)` checks the explicit world/eyes `H264/90000` descriptor and parses bounded fmtp. RFC6184 defines missing `packetization-mode` as0; mode 1 enables STAP-A/FU-A and mode 2 is explicitly unsupported. Duplicate parameters, invalid profile hex and malformed/noncanonical base64 parameter sets reject. Unknown fmtp values are retained, with case-folded names, alongside the unchanged original descriptor. Signaled `profile-level-id` yields a possible `avc1` codec string; it does not establish decoder support, image dimensions or agreement with every SPS. Owned `sprop-parameter-sets` bytes remain separate and are never inserted automatically.

The depacketizer supports:

| Packetization | Output |
| --- | --- |
| Single NAL, types1–23 | One complete encoded NAL, including original header/emulation-prevention bytes |
| STAP-A, type24, mode 1 | Every complete length-prefixed member, in source order; no nested aggregation |
| FU-A, type28, mode 1 | One complete NAL only after a consecutive matching start-to-end fragment sequence |

Pending FU-A returns an empty result list; no partial NAL is delivered. Complete output has `data.kind:'nal-units'`, `packetization`, typed `units[].type/referenceIdc/bytes`, native RTP timestamp, SSRC, sequence evidence and the last contributing marker. `raw.readings` retains every exact contributing packet, source descriptor, individual receipt time, source clock/anchor and upstream sequence diagnostics. Original caller bytes are snapshotted before buffering. An emitted result cannot overwrite a pending unit or the private duplicate fingerprint. `neonH264AnnexB(units,maxBytes?)` explicitly concatenates complete NALs with four-byte start codes and a separate output budget; it does not inject parameter sets or alter payloads.

These are **complete NALs, not complete video pictures/access units**. An RTP marker is retained as evidence and never used to end a fragmented NAL or certify a frame. The separate access-unit helper below supplies an explicit supported SPS/PPS/slice workflow. Type5 indicates the native IDR NAL type; this helper does not turn that into a generic key-frame/clinical-quality claim. Production does not automatically configure WebCodecs, FFmpeg, PyAV, audio or a renderer.

Source/connection/device/transport, selected sensor and complete descriptor are pinned. The first SSRC pins that lifetime unless `expectedSsrc` is supplied explicitly; cross-source changes fail terminally. Source restarts require a fresh depacketizer. Packet headers are reread from the authoritative raw RTP bytes. Observed sequence gaps, exact duplicates and reordered packets are computed independently; there is no jitter buffer, reorder wait, retransmission or loss concealment. Modulo16-bit classification cannot distinguish every restart or jump of at least half the sequence space; no gap-free/lossless claim is made.

Loss/interruption/expiry/forbidden-bit/reserved-type/orphan records use `data.kind:'discard'` with a typed reason and exact affected packet evidence. A missing fragment discards its entire buffered NAL; later orphan continuations are also observable. Exact duplicate/older packets do not append data or disturb a valid pending fragment. Same sequence with different bytes, malformed lengths/FU headers, unsupported packetization, source drift and capacity failures close the codec and release pending state. Retain the upstream raw readings separately if an error journal must also capture terminal failures. Forbidden-bit packets are conservatively discarded; reserved packet types0/30/31 are ignored with a record. The FU reserved R bit is ignored as required by RFC6184 and counted; its original byte remains in `raw`. Empty FU payloads are supported; combined start/end bits and nested fragments reject.

`timestampUnixNs` uses the first contributing reading's existing clock evidence. If it was undefined, it stays undefined even if a later packet gains an anchor. All later clock evidence remains in `raw.readings`; no receipt-time or encoder-timestamp substitution occurs. This does not provide clock synchronization, video/gaze alignment or optical calibration.

Default bounds are 8 MiB per NAL, 8 MiB retained complete RTP bytes per fragmented NAL, 4096 fragments, 128 STAP members and 2s whole fragment age. Maximums are 32 MiB/32 MiB/65536/4096/120s. The existing RTP decoder caps one raw packet at 1 MiB. NAL byte count starts at the reconstructed one-byte header, including for empty fragments. Age uses a host monotonic clock and never renews on intermediate fragments; `expire()` checks idle state explicitly. There is no background timer. `finish()` emits an end-of-input discard for any unfinished NAL and closes; `close()` just releases state without output or stopping the source. Own buffers and references are bounded; these quotas are not an exact VM/native heap measurement. Fragment chunks are retained and copied once on completion rather than repeatedly concatenated.

The independent Python stdlib fixture contains68 original vectors/138 packets covering every split of a test NAL, STAP-A, empty FU payloads, reserved R bits and sequence rollover. A real RTSP/UDP/RTCP feed passes through the Node worker and authenticated HTTP route into the same helper; the offline package proof repeats it with no optional backend. An installed Edge156.0.4314.42 module worker also encoded two actual34×30 H264 pictures (48×32 SPS coded size), packetized them through all three modes into47 RTP packets including a final AUD, reassembled byte-identical NALs and independently delimited pictures, and decoded pixel-identical reference/reassembled images. Every RTP marker was removed. The browser proof is development evidence; the explicit shipped coordinator uses host codecs and does not establish physical Neon acceptance.

The [browser WebSocket source](#browser-websocket-acquisition) now transports these same readings through the pinned public monitor RTSP/interleaved contract. H264 helpers work after either explicit transport choice; no upstream monitor/library runtime is bundled.

Protocol facts were audited against [RFC6184](https://www.rfc-editor.org/rfc/rfc6184.html), including sections5.1/5.4/5.7.1/5.8. Source hashes and exact validation scope are recorded in [neon-coverage.json](../../../evidence/coverage/neon-coverage.json); the source RFC and SDK runtime are not bundled.

## Explicit H264 picture assembly

```js
import { createNeonH264AccessUnitAssembler } from 'health-codec/local/neon';

let pictures;

try {
  for await (const result of eyes.stream('video')) {
    if (result.status !== 'ok') continue;
    for (const reading of result.data.video.readings) {
      pictures ??= createNeonH264AccessUnitAssembler({
        source: reading.source,
        descriptor: reading.descriptor,
      });
      for (const event of pictures.push(reading)) {
        if (event.data.kind === 'access-unit')
          await consumeEncodedPicture(event.data, event.raw);
        else await recordDiscard(event.data, event.raw);
      }
    }
  }
  if (pictures)
    for (const event of pictures.finish()) await consumeFinalEvent(event);
} finally {
  pictures?.close();
  await eyes.disconnect();
}
```

This helper **includes** the NAL depacketizer; pass the original video readings directly. The native getter, `.api` tools and authoritative `data/raw`/wire v1 remain unchanged. It is synchronous, opens no sockets, loads no SDK/decoder, and works inside an existing browser/Node acquisition worker or after the authenticated gateway. No additional import path or backend dependency is needed.

`data.kind:'access-unit'` contains complete observed NALs in native order, an explicit syntax `boundary`, first/last slice prefixes, active PPS/SPS metadata and separate owned active `parameterSets.sequence/picture` bytes. The `idr` flag is the native IDR syntax classification. It does **not** certify valid entropy-coded macroblocks, that every macroblock exists, source quality or native decoder support. `units` never receives injected parameter sets. A decoder may explicitly consume the active sets, including those supplied out of band in SDP; an AnnexB WebCodecs key chunk needs its relevant SPS/PPS in the chunk, while another backend may require its own configuration form. Decoder configuration is a separate explicit operation.

`raw.readings` retains each unique contributing RTP reading once, including non-VCL prefixes. `raw.boundaryReadings` separately retains the next-picture/non-VCL packet evidence that ended the old access unit. One STAP can contribute evidence to more than one result; returned packet/NAL/parameter buffers are copied so changing a delivered result cannot mutate the buffered following picture or private active sets. The picture's RTP timestamp and `timestampUnixNs` come from its **first VCL reading**, rather than an earlier SPS/PPS/SEI prefix; an absent first VCL UTC stays absent. Every original prefix/fragment clock and receipt time remains in raw. Header POC values and frame numbers are retained as syntax fields, not converted into source time or display order.

The independent implementation follows [ITU H264(08/2021)](https://www.itu.int/rec/T-REC-H.264-202108-S/en)7.3.2.1.1, 7.3.2.2, 7.3.3 and 7.4.1.2.3–5. Picture comparison uses frame number, PPS ID, zero/nonzero reference status, POC fields, IDR status and IDR picture ID. An increasing `first_mb_in_slice` can continue a multi-slice picture; it is not a boundary by itself. AUD, SPS, PPS and SEI following VCL start the next access unit. End-of-sequence/end-of-stream remain attached to their picture. RTP marker and timestamp changes never fabricate a boundary. VCL slices belonging to one picture must retain the same RTP timestamp; contradictory evidence fails explicitly.

The deliberately bounded subset is progressive8-bit4:2:0 Baseline, Main, Extended and High AVC with in-order primary slices. High-profile scaling-list syntax and POC types0/1/2 are parsed. Header reader hints expose the actual SPS-derived `codec`, coded size, luma crop rectangle, bit widths, POC mode and the exact slice fields. The standalone `readNeonH264SequenceHeader`, `readNeonH264PictureHeader`, `readNeonH264SlicePictureId`, `readNeonH264SliceHeader` and `neonH264StartsNewPicture` functions use the same rules. They read the prefix needed for boundaries; VUI/HRD, remaining PPS extensions, reference marking and entropy data are unparsed native bytes. SPS crop does not apply VUI sample aspect ratio, rotation or other display transforms. Browser `VideoFrame` coded size may also have backend padding; pixel copies must use the decoder's actual visible rectangle/display size.

Field/MBAFF coding, other profiles/chroma/bit depths, partitioned slices, redundant pictures, FMO, arbitrary slice order, auxiliary/multiview/scalable extensions and unknown NAL types are explicitly unsupported. Repeated/non-increasing slice macroblock starts reject instead of assuming an independent frame. This is a precise source subset, not universal AVC conformance validation. The original NAL-only helper remains available for a backend that supports broader syntax.

Initially, the assembler waits for a first-macroblock0 IDR with its active parameter sets. Delta-only joins, missing contexts and incomplete first slices generate typed discard records. Observed transport loss, forbidden/reserved input, fragment interruption/expiry or whole-AU expiry discards the affected picture, clears cached parameter sets and waits for fresh in-band SPS/PPS plus another IDR. SDP sets initialize a new lifetime but are not silently reused after loss; when the source requires fresh out-of-band configuration, reopen with a newly negotiated descriptor and a new assembler. Exact duplicates/older packets remain visible without damaging the valid in-order pending picture. There is no reorder wait, retransmit, loss concealment or invented continuity.

An access unit is delivered after the next syntax boundary, so a stream without delimiters normally introduces one-picture lookahead. `expire()` checks idle age explicitly; there is no timer. A normal live `finish()` cannot establish that the last picture was complete:it emits `incomplete-access-unit` (or `no-picture` for prefixes) and closes. Explicit end-of-sequence/end-of-stream syntax can finish the last picture. `close()` releases state quietly without stopping the upstream camera. Ownership, unsupported syntax, malformed headers, clock regression and budget errors are terminal for both codec layers; keep the upstream raw journal if terminal failures must also be recorded.

| Access-unit budget | Default | Maximum |
| --- | --- | --- |
| Sum of complete NAL bytes plus unique retained RTP bytes | 16 MiB | 64 MiB |
| Complete NALs, including prefixes | 1024 | 4096 |
| Unique RTP readings | 8192 | 65536 |
| Whole access-unit age | 2s | 120s |
| Private active SPS/PPS bytes | 64 KiB | 1 MiB |

Each SPS/PPS is capped at 8192 bytes; IDs bound the cache to 32SPS/256PPS entries. The prefix bit reader consumes at most 32768 bits without copying/scanning the entire entropy payload. Existing per-NAL/fragment/packet limits also apply. Chunks are retained once and copied for output; there is no repeated growing concatenation. These are explicit buffer quotas, not a VM/native heap measurement or hardware throughput guarantee.

The original Python stdlib header fixture covers four profiles, scaling lists, POC0/1/2, IDR/PPS/reference/POC boundaries, crop and unsupported variants. Its slices are **header-prefix vectors**, not entropy-coded image fixtures. The separate real Edge module-worker proof encodes actual pictures, removes every RTP marker, independently assembles access units and compares decoded reference pixels exactly. The RTSP/UDP/RTCP→worker→authenticated HTTP proof also exercises multi-slice assembly and exact source clocks/packets with no optional backend. Focused checks and source hashes are recorded in [neon-coverage.json](../../../evidence/coverage/neon-coverage.json). Physical Neon remains an acceptance gate; the WebSocket transport has its own source-boundary proof above. The following opt-in decoder supplies bounded pixel conversion and consumer credit; PCM audio follows in its own section.

## Opt-in streaming video decode

```js
import { createNeonVideoDecoder } from 'health-codec/local/neon';

let video;

try {
  for await (const result of eyes.stream('video')) {
    if (result.status !== 'ok') continue;
    for (const reading of result.data.video.readings) {
      video ??= createNeonVideoDecoder({
        source: reading.source,
        descriptor: reading.descriptor,
        onResult: async (frame, signal) => {
          if (frame.data.kind === 'rgba') await consumeRgba(frame, signal);
          else await recordDiscard(frame, signal);
        },
      });
      await video.push(reading);
    }
  }
  await video?.finish();
} finally {
  video?.close();
  await eyes.disconnect();
}
```

This **includes** the NAL and progressive AVC access-unit layers; feed original native readings directly. The existing video getter stays encoded and `.api` remains the native control tree. Construction/import does not create a codec or load a backend. On the first eligible delimited picture, the helper explicitly uses the host's standard `VideoDecoder`/`EncodedVideoChunk`. Browser support is optional; Node/other hosts can inject compatible constructors through those two named options. Missing/unsupported codecs fail with a sanitized `NeonError('unsupported')`. No FFmpeg, PyAV, native binary, package install, network request or automatic upload occurs. Run this helper in an existing acquisition/module worker for high-rate video; it does not create a second worker or connection automatically.

`push` admits native readings and waits when the bounded decoder/consumer window is full. It does not promise that every admitted picture has already produced pixels:prediction/reorder delay can require later pictures. `onResult` receives owned `data/raw` payloads and a lifetime `AbortSignal`; callbacks are serialized and resolving one returns consumer credit. Await each `push`; a concurrent caller operation rejects `busy` without changing the active operation. `expire` applies the existing explicit assembler age checks. Output/copy/consumer deadlines remain active even while the caller is idle. `error` exposes a stored sanitized asynchronous failure; the next operation rejects that same failure. Consumer exceptions become `upstream`; arbitrary native exception text is not returned.

Successful output is `data.kind:'rgba'`, `format:'rgba8'`, visible `width/height`, tight `stride`, owned `pixels`, actual SPS codec and native sensor/SSRC/RTP/UTC evidence. `raw` retains the exact AU's contributing/boundary RTP readings plus `accessUnit`, including original encoded NALs, active parameter bytes and parsed headers. The decoder's AnnexB representation is deliberately separate:an IDR chunk places its exact active SPS/PPS after an optional AUD and before other prefixes/VCL, replacing parameter NALs only in this derived chunk. This handles SDP-only parameters without changing native `units` or raw bytes. Delta chunks retain native NAL order. Backend RGBA/color conversion is an interpretation, not lossless recovery of original camera sensor/color counts.

The helper copies the backend's actual `visibleRect`; coded dimensions may include padding. Visible pixel dimensions must agree with SPS crop. `decoderGeometry` separately retains actual coded size, crop rectangle and display size, so sample-aspect-ratio/display geometry is not collapsed into source pixels. `decoderColorSpace` retains the backend's nullable native color fields. Every `VideoFrame` closes after copying, before waiting for consumer credit. Outstanding frames and the decoder close on failure, cancellation, deadline or explicit close; late callbacks from closed/replaced generations close without delivery.

`timestampUnixNs` remains the first VCL's original bigint or undefined. It is never filled from a browser timestamp, receipt clock or local sequence number. For native decoder correlation, `relativeRtpTicks` unwraps signed 32 RTP deltas within a decoder generation; `decoderTimestampUs` is exact bigint-derived floor(`ticks×1000000/90000`), then checked for a safe Number. This is a relative presentation timeline, **not UTC**. It supports RTP rollover and out-of-decode-order presentation timestamps. Outputs correlate by this timestamp and must be strictly increasing in presentation order; duplicate/unknown native outputs fail visibly. The ordinary half-range RTP ambiguity still applies to restarts or very large jumps. `decoderGeneration` identifies a fresh native prediction context; relative time starts over there. Raw clocks remain available across that reset.

Prediction state persists across pictures:there is no per-picture flush. WebCodecs flush requires the next chunk to be a key picture, so this implementation flushes only when finishing or replacing/resetting the native context. On observed loss, valid previously delimited AUs drain before the decoder closes; the damaged AU is never submitted. The assembler still requires fresh parameter sets/IDR as described above. SPS/PPS changes also drain/replace the context; delta pictures awaiting a new IDR produce `decoder-waiting-for-idr` rather than being mislabeled key pictures. A successful flush with missing native outputs produces `decoder-no-output` records with the original AU evidence. No blank images or loss concealment are fabricated.

`finish()` processes explicit final syntax, flushes already delimited pictures, delivers the final assembler discard if a live stop left an unterminated picture, and closes. It does not use the final RTP marker to fabricate the last picture. `close()` releases immediately and signals callbacks; it neither stops the camera nor waits indefinitely for user code. Lifetime `signal` cancellation and per-operation `{signal}` are supported. A pre-aborted operation is rejected without closing the existing stream; mid-operation abort is terminal because the codec may already have consumed input. An injected native backend or callback that ignores cancellation cannot be forcibly stopped in the same JS realm; worker/process isolation remains the host boundary.

| Decoder budget | Default | Maximum |
| --- | --- | --- |
| Pictures retained across native delay, copy and consumer credit | 8 | 32 |
| Encoded NAL/RTP/parameter retention estimate | 32 MiB | 256 MiB |
| Visible RGBA bytes per picture | 64 MiB | 256 MiB |
| Whole operation and admission-through-credit deadline | 10s | 120s |

Actual coded width/height are capped at 8192 each. Encoded accounting includes NALs, contributing/boundary RTP, parameter bytes and 4096 bytes metadata allowance per AU; it is not an exact heap/native codec allocation measurement. AU/fragment quotas also apply. One visible RGBA copy is active at a time and callback work is serialized; queued native frames/encoded provenance count against the picture window. The host's codec may retain its own reference surfaces. Choose a sufficient bounded window for the selected stream's reorder delay; an undersized window or stalled consumer fails by deadline instead of growing without limit. Default acceleration is `no-preference` with latency optimization enabled; explicit host preferences remain optional.

The dedicated lifecycle tests use a clearly synthetic WebCodecs-compatible host to exercise delayed/reordered output, credit, loss/configuration changes, RTP wrap and negative floor rounding, missing frames, late callbacks, abort/deadline/resource cleanup and budgets. These tests do not claim entropy decoding. Separately, the **shipped helper** runs in a real Edge module worker against actual cropped H264 key/delta pictures and returns exactly the original decoder's pixels with native UTC still undefined. Browser tooling is development-only and host supplied; no browser or media backend is downloaded by the package. Physical Neon/mobile permissions, hardware decoder throughput and other AVC variants remain pending. AAC units and the opt-in streaming PCM helper are documented below; the WebSocket transport is documented above.

The implementation was checked against [WebCodecs4.5/4.6](https://www.w3.org/TR/2026/WD-webcodecs-20261019/#videodecoder-interface) and the [AVC WebCodecs registration](https://w3c.github.io/webcodecs/avc_codec_registration.html), including complete-AU input, AnnexB key parameters, flush/key semantics and resource lifetime. Exact validation is recorded in [neon-coverage.json](../../../evidence/coverage/neon-coverage.json).

## AAC audio access units

```js
import { createNeonAacDepacketizer } from 'health-codec/local/neon';

let audio;

try {
  for await (const result of eyes.stream('audio')) {
    if (result.status !== 'ok') continue;
    for (const reading of result.data.audio.readings) {
      audio ??= createNeonAacDepacketizer({
        source: reading.source,
        descriptor: reading.descriptor,
      });
      for (const event of audio.push(reading)) {
        if (event.data.kind === 'access-units')
          await consumeEncodedAudio(event.data, event.raw);
        else await recordDiscard(event.data, event.raw);
      }
    }
  }
  if (audio)
    for (const event of audio.finish())
      await recordDiscard(event.data, event.raw);
} finally {
  audio?.close();
  await eyes.disconnect();
}
```

The microphone must be enabled in Companion and the advertised audio track selected. Keep one existing `neonDevice` audio stream open:individual `getAudio()` calls stop their owned source and cannot retain an AAC fragment across sessions. The getter stays native encoded RTP and `.api.connection().client` stays the native control tree. This explicit helper opens no sockets, changes no recording/microphone settings, installs no decoder and performs no playback, resampling or upload. Run it in an existing acquisition/server/module worker; the same native readings cross the authenticated HTTP/socket gateway using the existing `data/raw` and wire v1.

`parseNeonAacConfiguration(descriptor)` reads the negotiated audio `MPEG4-GENERIC` fmtp and exact `config` AudioSpecificConfig (ASC). `readNeonAacAudioSpecificConfig(bytes)` exposes that bounded configuration reader independently. Sampling frequency, channel count and coded frame duration come from **ASC**, not a fixed nominal Neon rate or guessed channel layout. Indexed frequencies7350–96000 Hz and explicit24-bit frequencies are parsed; channel configurations1–7 map to 1, 2, 3, 4, 5, 6, 8 channels. Channel configuration is retained; this does not relabel microphone hardware or calibrate physical channels. The short-frame flag explicitly distinguishes960 versus1024 coded samples.

The supported source subset is:

| Field | Supported value |
| --- | --- |
| Sensor/encoding | `audio` / case-insensitive `MPEG4-GENERIC` |
| RTP mode/stream | `AAC-hbr`, streamType5 |
| AU header | sizeLength13, indexLength3, indexDeltaLength3 |
| Codec | AAC-LC audioObjectType2 / `mp4a.40.2` |
| Clock | Negotiated RTP clock equals the ASC sample rate |
| Frame duration | ASC960/1024; signaled constantDuration must agree |
| Interleaving/timing/auxiliary fields | Absent or zero; nonzero alternatives explicitly unsupported |

The RTP-clock equality is this implementation's subset, not a universal RFC requirement. A decimal signaled `profile-level-id` is required and retained without claiming decoder support. Optional objectType, when present, must be64. Unknown fmtp attributes retain exact trimmed values under frozen case-folded names; duplicate names, bad decimal/hex and size conflicts reject. The original descriptor/fmtp remains in raw. ASC bytes are owned, limited to 64 bytes and never rewritten. Program Config Elements, enabled SBR/HE/PS, core-coder dependence and unrecognized extensions reject. The standard sync extension explicitly disabling SBR is accepted and exposed as `signaledSbr:false`; absence stays undefined. Other trailing data is not silently ignored.

Complete output is `data.kind:'access-units'` with `packetization:'complete'|'fragmented'`, typed configuration and `units[].bytes/size/header/offsetTicks/rtpTimestamp/durationTicks`. These are complete **encoded AAC units**, without RTP/AU headers or added ADTS framing; they are not PCM or validated entropy-coded audio. `header.index` is present for the first unit and `header.indexDelta` for subsequent units; all are zero in this non-interleaved subset. Raw AAC data can be passed explicitly to a compatible codec with the exact ASC description. The separate [AAC WebCodecs registration](https://www.w3.org/TR/2026/DNOTE-webcodecs-aac-codec-registration-20260924/) defines raw AAC plus ASC and key chunks; codec availability, decoder output grouping, priming/padding and resource lifetime remain backend concerns. The opt-in streaming PCM coordinator is documented below; no automatic decoder or silence insertion is added to native getters.

The base `rtpTimestamp` and `timestampUnixNs` are the first contributing reading's original evidence, corresponding to the packet's first AU. Undefined UTC stays undefined even when a later fragment gains an anchor. Each aggregated unit has an explicit `offsetTicks` and duration from ASC; its projected RTP timestamp wraps modulo2^32. No new measured UTC is fabricated for later aggregated units. Consumers can combine source anchors and the explicit offsets according to their timing policy; all native anchors, receipt times, upstream sequence diagnostics and exact contributing RTP bytes remain in `raw.readings`. Encoder priming/coded duration does not establish microphone capture timing or audio/gaze alignment.

The independent parser follows [RFC3640](https://www.rfc-editor.org/rfc/rfc3640.html)3.1, 3.2.1, 3.2.3.1 and 3.3.6. A packet contains one/more complete AUs or one fragment. The AU-header declares the **entire AU size**, not the fragment size. Aggregated bodies must match every declared size exactly. A fragmented AU requires consecutive sequence numbers, the same timestamp/declared size, nonempty fragment bodies, exact accumulated size and a final marker. Intermediate fragments must not finish the declared size. RFC3640 marker semantics differ from the H264 helper:complete AAC packets/final fragments require marker1; other fragments require marker0. A marker alone never establishes valid AAC content.

There is no jitter/de-interleave/retransmission queue. Nonzero AU-index-deltas, signaled interleaving and backwards/non-increasing completed AU timestamps reject explicitly; RTP rollover is supported with the ordinary signed-half-range ambiguity. Exact duplicates and older packets generate typed discard rows without damaging a valid pending fragment. Same sequence with changed bytes is terminal. Observed loss/expiry poisons that fragmented AU timestamp so later continuations cannot be stitched into a damaged frame; new timestamps recover. Timestamp changes/full-AU interruptions report the old fragments. A join on a final fragment or an underfilled final marker emits `orphan-fragment`/`incomplete-fragment`, never partial AAC bytes. Raw records remain owned and modifying a returned result cannot overwrite a private fragment, future configuration or duplicate fingerprint.

| Budget | Default | Maximum |
| --- | --- | --- |
| Encoded bytes per AAC AU | 8191 | 8191(RFC13-bit size) |
| Complete AUs per packet | 128 | 4095 |
| Complete retained RTP bytes per fragmented AU | 1 MiB | 8 MiB |
| Fragments per AU | 1024 | 65536 |
| Whole fragmented-AU age | 2s | 120s |

The shared RTP parser caps a single packet at 1 MiB. Fragments are held as packet chunks and copied once on completion, without repeatedly concatenating a growing buffer. Quotas bound retained buffers/references, not exact VM/backend heap use. Incoming fragments do not renew age. `expire()` explicitly checks idle age with a monotonic host clock; there is no background timer. `finish()` emits an end-of-input discard for an unfinished AU and closes; `close()` releases quietly. Structural, unsupported, ownership, clock-regression and budget errors close the codec. Keep the upstream native journal if terminal faults must also retain the triggering packet.

Validation includes19 focused codec tests, 93 independent Python ASC configurations and 33 original packet vectors covering every cut and one-byte fragments. These packet-layout vectors contain synthetic entropy bytes and do not claim actual AAC decoding. A separate original synthetic440 Hz signal is encoded with development-only PyAV18.1.0/FFmpeg into9 actual AAC-LC units at 8 kHz mono. In the installed Edge module worker, the new helper reassembles those units through aggregation, fragmentation and sequence/timestamp rollover, then the real browser decoder produces exactly the same9216 reference PCM samples before/after reassembly. This is decoder-reference equivalence, not lossless recovery of pre-encoding audio; encoder delay/padding is not trimmed. This browser has no tested AAC encoder configuration, so the evidence explicitly identifies the independent PyAV encoder. Tools/binaries are outside the packages; only original encoded fixture bytes and generator source are retained for development tests.

The actual RTSP/UDP/RTCP→worker→authenticated HTTP proof exercises those original AAC frames, source routing, bigint native time, exact packet retention and TEARDOWN with no optional runtime backend. Together with existing Neon checks, 68 focused tests and strict public consumers pass. The full repository suite is not rerun. Physical microphone/Companion firmware, platform permission behavior, other AAC/transport variants and sustained throughput remain unverified. Precise source hashes, fixture generation versions and acceptance limits are recorded in [neon-coverage.json](../../../evidence/coverage/neon-coverage.json).

### Opt-in streaming PCM audio

`createNeonAudioDecoder` composes the same AAC configuration/depacketizer with a lazy host WebCodecs `AudioDecoder`. It consumes the existing native readings and delivers owned planar Float32 PCM alongside exact encoded evidence. Native `getAudio()`/`stream('audio')` remain encoded; the helper opens no connection, changes no microphone/recording settings and installs no backend. Browser codec support is platform dependent. Node hosts may explicitly inject compatible `AudioDecoder`/`EncodedAudioChunk` constructors; there is no implicit fallback or download.

```js
import { createNeonAudioDecoder } from 'health-codec/local/neon';

let audio;

try {
  for await (const result of eyes.stream('audio')) {
    if (result.status !== 'ok') continue;
    for (const reading of result.data.audio.readings) {
      audio ??= createNeonAudioDecoder({
        source: reading.source,
        descriptor: reading.descriptor,
        onResult: async (result, signal) => {
          if (result.data.kind === 'pcm')
            await processAudio(result.data.planes, result.raw, signal);
          else await recordDiscard(result.data, result.raw);
        },
      });
      await audio.push(reading);
    }
  }
  await audio?.finish();
} finally {
  audio?.close();
  await eyes.disconnect();
}
```

Use a single acquisition stream in an existing module/acquisition worker. This keeps native decoding, Float32 copies and consumer work off the UI thread. Serialized `onResult(result,signal)` is consumer credit:resolve when ready for more. `push()` snapshots the input before waiting for admission and resolves when admitted, which can precede native output. One public operation runs at a time; concurrent operations reject `busy` without creating a caller queue. The usual authenticated server/wire v1 can carry the resulting `data/raw`, including Float32Array planes and bigint source clocks. The helper itself contains no HTTP/socket worker or vendor runtime.

`data.kind:'pcm'` provides `format:'f32-planar'`, `planes` (one owned Float32Array per channel), `frames` (per channel), `sampleRate`, `channels`, `nativeFormat`, `decoderTimestampUs`, `decoderDurationUs` and `decoderGeneration`. The native backend performs explicit conversion to Float32; there is no resampling, filtering, normalization, playback or synthesized silence. ASC determines expected rate/channel count; native output that disagrees fails visibly rather than silently accepting an implicit different configuration. Channel indices retain the signaled order; this does not infer physical microphone positions or calibration.

PCM blocks may split an encoded AU or cover several AUs. `raw.contributions[]` records `input.encoded` (typed access-unit result), `input.unitIndex`, `input.relativeRtpTicks`, `input.decoderTimestampUs`, `input.decoderGeneration`, `offsetFrames`, `frames` and `outputOffsetFrames`. These ranges describe which coded timeline intervals the PCM covers, not independent acoustic measurements. `raw.encoded` deduplicates contributing results; each preserves original packets, SSRC, sequence, ASC, AU bytes, native RTP/UTC/anchor/receipt evidence. Private submission bytes are snapshotted before exposing a shared aggregate to a consumer. Normalized PCM has no fabricated source UTC or single guessed RTP timestamp; source timing remains in these exact contributions.

Each fresh generation starts its presentation timeline at zero. Input timestamps use bigint floor(sample ticks×1000000/sampleRate); RTP rollover is handled by the source AU parser and consecutive modular duration checks. Native output must be monotonic, nonoverlapping and fully within admitted sample intervals. At most one microsecond of integer timestamp/duration rounding is accepted when correlating native output to the nearest sample tick. PCM coordination supports ASC rates through384 kHz so rounding remains below half a sample; the encoded ASC parser retains its wider explicit-frequency format coverage. Unknown/outside/overlapping/retimestamped outputs fail rather than guessing provenance. This is an explicit supported backend contract, not a promise that every conceivable audio implementation groups or timestamps output identically.

WebCodecs may discard codec-signaled priming samples, and encoder padding can be present. There is no unconditional one-AU/one-output assumption or hardcoded1024-sample delay trim. When a later output advances past uncovered input, or a final flush leaves any uncovered interval, the helper emits `reason:'decoder-unrepresented'` with the exact `frames` and raw contribution (`outputOffsetFrames:undefined`). The reason could be priming, trimming or native omission; the helper does not invent the cause. It never labels those samples silent, lossless or capture-aligned. The ordinary AAC discard reasons also retain their encoded source record.

Prediction/overlap state persists between normal inputs; there is no per-AU flush. Observed packet loss, fragment expiry/interruption or a discontinuity from the exact ASC duration drains valid pending audio, records uncovered input, and closes/replaces the native context. Duplicate/older packet reports do not reset valid state. All chunks use the AAC-required `type:'key'`. `finish()` flushes the final context, delivers credit-controlled reports and closes. `close()` releases synchronously without stopping the upstream microphone. Lifetime `signal` and per-operation `{signal}` are supported; pre-aborted requests reject without damaging an existing stream, while abort after admission is terminal. Delayed callbacks from an old/closed generation only release their native resources.

| Audio decoder budget | Default | Maximum |
| --- | --- | --- |
| AUs across native delay and consumer credit | 32 | 256 |
| Conservative encoded/RTP retention estimate | 8 MiB | 64 MiB |
| Queued PCM/discard callbacks, including active credit | 32 | 256 |
| PCM bytes across consumer credit | 8 MiB | 64 MiB |
| PCM bytes per native output block | 4 MiB | 64 MiB |
| Operation and AU-admission-through-credit deadline | 10s | 120s |

The AAC fragment/packet limits also apply. Encoded accounting conservatively charges contributing RTP, twice the current AU bytes and 4096 bytes metadata per admitted AU, including shared aggregates again. One bounded depacketizer result/private submission snapshot can also be active during admission; budgets are not exact VM/native heap measurements. Native output cannot wait inside its synchronous callback, so exhausted output/block/PCM quotas fail `capacity`; input admission otherwise waits for consumer credit within the deadline. Choose enough bounded AU/output credit for the backend's codec delay and grouping. An undersized window or a backend that only emits after unbounded input fails by deadline. No pressure-driven flush changes the stream.

Native `AudioData` is copied and closed before any consumer runs. Every retained AU has an admission-through-credit timer even between calls. Async native/consumer errors are sanitized into `error`; the next operation rejects the stored failure. Closing clears queued private references, aborts the consumer signal and wakes blocked operations. A user callback or injected backend that ignores cancellation cannot be forcibly stopped in the same realm; worker/process isolation remains the host boundary.

Validation adds 22 focused lifecycle tests for split/grouped/primed/no-output paths, stereo rounding, loss/recovery, retention/credit, source mutation, stale callbacks, deadlines, abort and resource cleanup. The **shipped helper** also runs in a real installed Edge module worker over 51 original synthetic RTP packets and 9 real AAC units, producing exactly the same9216 Float32 samples as direct native decoding. It preserves undefined source UTC and ends with zero pending units. This is reference decoder equivalence, not recovery of pre-encoding samples or a physical microphone test. Strict public consumers include native constructor injection and precise PCM/provenance hints. The encoder/browser harness stays development-only. Source audit follows [WebCodecs3.5/3.6 and AudioData](https://www.w3.org/TR/2026/WD-webcodecs-20261019/#audiodecoder-interface) and [AAC registration2–5](https://www.w3.org/TR/2026/DNOTE-webcodecs-aac-codec-registration-20260924/).

Pinned primary references and content hashes are in [neon-coverage.json](../../../evidence/coverage/neon-coverage.json):

- [Neon realtime API](https://docs.pupil-labs.com/neon/real-time-api/) and [protocol guide](https://pupil-labs.github.io/pl-realtime-api/dev/guides/under-the-hood/).
- [OpenAPI](https://github.com/pupil-labs/realtime-network-api) at 489f4871ac20b5d565f60f92d3200dd4524e77de (Neon2.1.0).
- [Realtime SDK](https://github.com/pupil-labs/pl-realtime-api) atddc80abd17f1932f23fcf2f8e4289721adeb2890.
- [Recording descriptor](https://github.com/pupil-labs/pl-neon-recording) at 48481fd26cc8ff1715fc171e903d11c71b50acbd.
- [RTSP1](https://www.rfc-editor.org/rfc/rfc2326), [RTP/RTCP](https://www.rfc-editor.org/rfc/rfc3550).

Browser WebSocket acquisition and Core YUV profiles are implemented at their documented source boundaries. The broader device/market work continues in the [canonical worklist](../../../../../docs/health-codec-worklist.md). Access approvals, physical/mobile behavior and sustained throughput remain explicit acceptance gates.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · Network feed · Core · neonDevice

`health-codec/local/neon` · [Type declarations](../../../dist/local/neon.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `neonDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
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
type Selection = Parameters<typeof neonDevice>[0];
type Definition = ReturnType<typeof neonDevice<Selection>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof neonDevice>[0];
  options: Parameters<typeof neonDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof neonDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
