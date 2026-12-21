# WEART TouchDIVER

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/WEART.md) · [API reference and types](#api-reference-and-types)

**Read finger movement and device events from TouchDIVER.** Start the compatible host and select the G1 or Pro device and the channels you need.

**External resources** · [WEART SDK](https://github.com/WEARTHaptics/WEART-SDK-Python/tree/d8ba11006eb9531a882e9f572c3382b00b29f652)

<details>
<summary>Supported formats and testing limits</summary>

Selected TouchDIVER G1/Pro TCP/native/common/finite roles

Independent framing and synthetic worker/server/lifecycle proof. Vendor runtime/model, physical timing and output acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read motion once](#connect-and-read-once). Check the console for the result.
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

### Motion · Host session · `weartDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/haptics/WEART.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `endpointRawAccess`, `source`, `model`, `macAddress`, `handSide`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { weartDevice } from 'health-codec-node/weart/device';

export async function runSensor({ options }) {
  const sensor = weartDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getAccelerometer();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `accelerometer`. Look for `points`, `handSide`. The connection closes after the read.

To try rotation, change `device.getAccelerometer()` to `device.getGyroscope()` in the task. Look under `result.data.gyroscope`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `points`, `handSide` |
| Rotation | `device.getGyroscope()` | `'gyroscope'` | `result.data.gyroscope` | `points`, `handSide` |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `thumb`, `index`, `middle`, `palm`, `thumbAbduction` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `known`, `format`, `type` |
| Profile or device status | `device.getProfile()` | — | `result.data.profile` | See format below |
| Devices | `device.getDevices()` | — | `result.data.devices` | See format below |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('output', input)`, `device.command('stop')`, `device.command('sendControl', input)` |
| `device.api` | `connection`, `bufferStats`, `sendQuery`, `sendControl`, `controlState`, `currentNative` |
| `device.api.connection()` | `close`, `output`, `stop`, `snapshot`, `current`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('accelerometer', (data) => {
  console.log(data?.points, data?.handSide);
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
  for await (const reading of device.stream('accelerometer')) {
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `weartDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Typed wire formats, pure encoding, framing, model differences and remaining stages](../../../docs/haptics/WEART.md).

integration.json owns source/protocol pointers. source.json pins the reference SDKs. This folder implements protocol stage1 with types.ts,constants.ts,error.ts,reader.ts,writer.ts and framer.ts. Public import health-codec/local/weart performs no I/O. Optional health-codec-node/src/integrations/weart owns stage2 passive TCP,stage3a selected/common reads and stage3b explicit finite/global controls. Entries:health-codec-node/weart (passive transport),health-codec-node/weart/session (native selected owner),health-codec-node/weart/device (weartDevice common factory). Exact inventory/hand guards run in worker and parent;raw access is whole-endpoint. Output roles/limits are host-owned,holds/stops/watchdogs run in the worker,and uncertain cleanup blocks controlled reopening until explicit incident-specific external recovery. Local write receipts never become physical confirmation. Stage4 source/server/package review completes the selected software baseline. lifecycle.mjs retains controlled cleanup uncertainty for shared server workers;the compact HTTP demo pins host configuration and entire-endpoint ownership. Physical middleware/G1/Pro acceptance remains priority1,last.

<!-- generated driver guide -->

## WEART TouchDIVER protocol and TCP stream

Priority 10, WEART stages1–4/4 software baseline implemented: independent typed protocol tools, optional Node TCP worker, selected G1/Pro reads/streams, finite authorized controls and reviewed HTTP/socket ownership. Import health-codec/local/weart for pure wire tools, health-codec-node/weart for passive native TCP, health-codec-node/weart/session for selected native callbacks/cache/control, or health-codec-node/weart/device for familiar common setup/getters/streams/commands. Actual middleware, G1/Pro, firmware and OS acceptance remains priority 1, last.

## Common selected device in a few lines

~~~js
import { createHealthApi } from 'health-codec/api';
import { weartDevice } from 'health-codec-node/weart/device';

const api = createHealthApi({
  glove: weartDevice({
    model: 'pro',
    macAddress: 'EXACT-NATIVE-MAC-TEXT',
    handSide: 'RIGHT',
    endpointRawAccess: true,
    source: {
      targetUserId: 'user-1',
      connectionId: 'session-1',
      deviceId: 'weart-endpoint',
    },
  }),
});

const glove = await api.start('glove', {});
const motion = await glove.getAccelerometer();
const nativeStatus = await glove.api.currentNative('WEART_TD_PRO_STATUS');
// When finished:
await api.close();
~~~

Construction is inert. setup({middlewareReady:false}) returns bridge instructions without a worker/socket. start({}) uses the host-pinned endpoint/model/MAC/hand/source policy and checks inventory via MW_GET_STATUS or WA_GET_STATUS plus DEVICES_GET_STATUS. Remote setup accepts only middlewareReady; it cannot change the host, selection, raw scope, callbacks or control roles. Desired feeds must already be enabled by an authorized owner, or explicitly enabled through the global role below. Setup sends no start/feed/calibration/actuator command. Read-only mode does not poll automatically. The shared callback bridge has its own pure health-codec/api/callback entry, so importing one WEART device does not load BLE, serial or other device registrations.

## Finite owned controls

~~~js
const api = createHealthApi({
  glove: weartDevice({
    model: 'g1',
    macAddress: 'EXACT-NATIVE-MAC-TEXT',
    handSide: 'LEFT',
    endpointRawAccess: true,
    source: {
      targetUserId: 'user-1',
      connectionId: 'session-1',
      deviceId: 'weart-endpoint',
    },
    controls: {
      exclusiveEndpoint: true,
      output: { maxHoldMs: 1000, force: { maxAbs: [0.3, 0, 0] } },
    },
  }),
});

const glove = await api.start('glove', {});
const receipt = await glove.command('output', {
  holdMs: 100,
  commands: [{ type: 'force', point: 'THUMB', force: [0.2, 0, 0] }],
});
// The independent worker schedules stopForce after this finite hold.
// To stop sooner:
await glove.command('stop', {});
await api.close();
~~~

Controls are disabled unless the host supplies controls.exclusiveEndpoint:true plus explicit output limits and/or globalCommands. This is an attestation of exclusive writer/actuator ownership for the whole expected endpoint inventory, not a cross-process lock or a medical exposure/calibration certificate. Host registration fixes the policy; remote setup/command payloads cannot replace it. Without permission, selected output/stop/sendControl methods report unsupported before writing. The passive connectWeartTcp surface remains read/query only. Profile controlPolicy describes the configured host policy; it is not a physical state observation.

output takes holdMs and commands. Each command selects one exact native point and one channel:force full XYZ vector, temperature level, or texture material/velocity XYZ/volume. The worker inserts the selected hand; caller handSide/MAC fields reject. G1 accepts THUMB, INDEX, MIDDLE, PALM; Pro also accepts ANNULAR, PINKY. Output requires a matching point explicitly reported connected in the selected model-status list. Native point-name casing is compared as an enum token; original status text is preserved. Temperature and force sensor absence on Pro does not remove its actuator channels; Pro tofFault is retained but is not treated as proof of an installed ToF sensor or a universal actuation fault.

| Host control policy | Expected native shape |
| --- | --- |
| output.maxHoldMs | Required finite integer ceiling1..60000; each cue supplies holdMs1..that ceiling |
| output.force.maxAbs | Three finite nonnegative component budgets; all three requested components remain unchanged, including signed zero; no scalar-to-axis or newton conversion |
| output.temperature | minLevel/maxLevel within SDK0..1; not Celsius; no default thermal grant |
| output.texture | Explicit materials0..21 or 255, maxAbsVelocity XYZ budgets and maxVolume0..100; no scalar-speed mapping or hidden amplitude change |
| globalCommands | Explicit subset of StartFromClient, StopFromClient, StartCalibration, StopCalibration, RAW_DATA_ON, RAW_DATA_OFF, exit, disconnect |
| maxStatusAgeMs | Default 2000; 100..60000 ms, using worker-observed middleware and every required model-status receipt time, not native envelope ts |
| statusPollMs | Default 500; 25..10000 ms, and<=maxStatusAgeMs/2; polls all required status IDs only while this owner holds finite output or global state |
| keepaliveTimeoutMs | Default 5000; 100..60000 ms; worker watchdog for parent keepalives, which never extend an output hold |

Omitted channel policies grant nothing. Requests are copied from approved own-data properties and checked independently in parent and worker. Duplicate point/channel entries, invalid vectors, unknown fields/accessors/symbols, nonfinite values, unapproved material IDs and out-of-envelope levels reject. There are at most 12 G1 or 18 Pro commands in one cue. The complete positive batch is one native write. Overlapping cues or a global command during owned output/stop reject busy; stop the current cue before starting another. One separate stop lane remains available while an output/global receipt is pending. A completed priority stop can cancel an in-flight cue receipt without poisoning a clean owner.

Before positive writes the worker requires fresh complete matching inventory; finite output additionally requires RUNNING middleware/app and actuationsEnabled:true. Point connectivity is rechecked on incoming status changes. Guardian status queries and an absolute freshness deadline run only while owned state exists. Missing/stale/reassigned/disconnected reports terminate the owner and attempt cleanup. Every report in a coalesced native batch is checked, including a temporary disabled state. The parent sends a bounded keepalive while ownership exists; high-frequency telemetry does not renew/starve that timer. Losing keepalives closes and cleans owned state in the worker even if the parent callback/UI thread is blocked.

The hold starts before the first positive socket write. Worker monotonic timers enqueue the matching stopForce/stopTemperature/stopTexture commands at expiry, independently of parent processing. A shared atomic lifetime flag prevents an already-cancelled parent's queued positive request from executing later; control requests also carry a reject-only host wall-clock expiry. Wall-clock changes do not extend the monotonic hold. There are at most three pending native writes and 16 KiB of checked Node writable backlog, with a reserved stop lane. OS/network buffers are separate. Socket reads/JSON parsing share this worker, so this is bounded software scheduling, not hard real-time hardware TTL or a guarantee of physical stop timing.

Output/global receipts expose acknowledgement:local-tcp-write-only and physicalConfirmation:not-reported. They confirm the local socket write callback, not hardware actuation, calibration completion, native command acknowledgement or a remote response. Output cueId is a local worker counter, never inserted into native messages or treated as a protocol correlation ID. api.controlState() is cached worker software ownership state with outputOwned, activeCue, globalOwned, uncertain and the most recent historical lastStop. Check cueId/outputOwned when another cue is active. No per-sample control-state copy or polling IPC is required.

stop writes paired commands only for the owned finite channels/points on the selected hand; it sends no middleware-wide stop or raw-feed disable. Another writer using those same hand/point channels cannot be isolated by this protocol, which is why exclusive endpoint ownership is required. It returns not-needed or local-stop-written with the paired native commands. Globals are explicitly controlled or cleaned on disconnect/watchdog. AbortSignal passed to output/sendControl/stop cancels while that request is pending and closes the owner for cleanup. After a receipt settles, use stop(), the session lifetime signal or close() to end an owned cue early. Generic methods:glove.command('output', request), glove.command('stop',{}), glove.command('sendControl', nativeCommand). Selected native methods:session.output(), session.stop(), session.api.sendControl().

For explicit startup/feed/calibration workflows, set only the intended globalCommands in host controls and call api.sendControl. StartFromClient with DEFAULT is bare native startup; WEART_HAND requires truthful clientType/clientVersion. RAW_DATA_ON/OFF requires an explicit native integer ts. Start/calibration/raw enable implies its paired StopFromClient/StopCalibration/RAW_DATA_OFF cleanup permission. Owned enabling state is marked before enqueue, so cancellation while awaiting the receipt still schedules the paired cleanup. No implicit application startup, calibration, feed enabling, exit, disconnect or invented acknowledgement occurs. Watch native status/calibration result events through the normal typed observer/currentNative tools.

## Uncertain cleanup and explicit recovery

close/abort/watchdog makes bounded stop/paired-global cleanup attempts before destroying the socket. Cleanup has a reserved write path even after the parent sets its cancelled lifetime flag. If stop fails, connection loss/identity drift/stale or malformed source state makes ownership uncertain, or a worker exits without a final clean state, the endpoint is quarantined for controlled reopening. Identity drift remains uncertain even when local stop bytes were written, because hand-addressed commands cannot prove which physical MAC received the stop. Read-only inspection remains available. No automatic reconnect, reset, quarantine eviction or silent retry is performed.

~~~js
import {
  weartEndpointState,
  recoverWeartEndpoint,
} from 'health-codec-node/weart/session';

const state = weartEndpointState({ host: '127.0.0.1', port: 13031 });
// After the owner has exited AND the host has externally verified reset/stop:
recoverWeartEndpoint({
  host: '127.0.0.1',
  port: 13031,
  quarantineId: state.quarantine.id,
  externalResetConfirmed: true,
});
~~~

Recovery checks the exact current incident ID and absence of an active reservation. It records only a host assertion, confirmation:host-asserted-external-reset; it sends no reset command and does not manufacture physical confirmation. Never automate this assertion as part of retry logic or grant it through an untrusted remote setup route. Quarantine/reservations use the canonical IP/port key in one loaded module realm; IPv4-mapped aliases normalize, butother addresses/proxies can still reach the same service. They are not durable across process restart and do not lock other SDK clients/processes. A host that needs persistent/distributed supervision must store the close/quarantine result and impose its own device/alias recovery gate. Registry capacity is 256 active endpoints and 256 combined controlled reservations/quarantines; capacity rejects new work without discarding incidents.

Selected close metadata includes transportReason, control and quarantine alongside reason/forced/socketClosed/workerExited. Final TCP diagnostics count explicit query writes, guardian poll rounds, native write calls/bytes and peak pending writes. These are software diagnostics, not device sensor logs or physical output telemetry. Native incoming bytes/events keep their original format. No live device, clinical exposure, firmware or OS acceptance is established by the local simulator tests.

Find the exact reported MAC/hand using your authorized WEART App inventory or the passive examples/weart.mjs status probe before constructing a selected handle. Selection does not silently adopt the first connected device.

| Common handle | Data and native limits |
| --- | --- |
| getActivity / activity stream | G1 selected-hand byte closures0..255 with source tracking/marker and optional native abduction/palm; Pro full selected-hand closure/abduction/wrist/quaternion data |
| getAccelerometer / accelerometer stream | points keyed by native finger/palm names with unchanged XYZ objects or explicit null axes blocks; only fields actually present are projected |
| getGyroscope / gyroscope stream | Same point-presence semantics, unchanged source XYZ values |
| getForce / force stream, G1 only | forceSensingRaw and/or forceSensingConverted per point; unknown converted physical unit is not invented |
| getTemperature / temperature stream, G1 only | ntcTemperatureRaw and/or ntcTemperatureConverted per point; converted values are native Celsius, not actuator levels |
| getEvents / events stream | Native discriminated message, including unknown events, for the authorized whole endpoint |
| getProfile | Selected identity, expected inventory, read capabilities and latest matching model status; raw contains the original middleware/model-status records |
| getDevices | Original selected model's full authorized device-status list and raw record |
| api.currentNative(type) | Specific native payload hints for all 28 wire IDs, including G1 ToF, Pro wrist/quaternion/master/button/node/fault/status fields and unknown JSON extensions |

Pro definitions expose no G1 analog force/temperature getters or streams. The universal coordinator still reports unsupported for unavailable metrics. No measured value is synthesized from an echoed actuator command. G1 ToF remains available through the full RAW_DATA native response; it is not renamed to an unrelated common health metric. Missing/empty sensor blocks do not create zero-filled measurements. Later records that omit a sensor do not overwrite its previous cached measurement; use freshness constraints when that matters.

Every getter and common stream returns the same raw record format:sequence, batchSequence, worker chunk-consumption clocks, parent observedMonotonicMs, source, selected, rawScope:endpoint and the complete frame. sequence is a host-observed frame counter, not a device sample/acquisition counter. The native ts, data timestamps and unedited bytes/text stay inside frame. Structural/native objects are frozen; typed-array bytes remain shared caller-visible buffers and must be treated as readonly while cached or observed. There is no per-consumer full-payload copy or unit conversion.

Getters read a bounded latest cache by default, so repeated calls can return the same native record. {afterSequence:n} waits for a newer source frame;{maxAgeMs:n} requires a recently host-observed cached value; maxAgeMs:0 waits for a future record after the request. Native clocks are not compared to the host for freshness. {timeoutMs, signal} bounds/cancels an individual cache wait without closing a healthy owner. The default wait uses readTimeoutMs. Cache waits are capped by maxPendingReads, default 16, max 64. These are source-native snapshots, not synchronized multi-sensor acquisitions or a historical data store.

Common streams receive every matching future reading through the existing held-credit bridge. There is one active common stream cursor per device; breaking it releases credit and leaves the connection available. Data before a stream starts remains only in the latest cache; no history is silently replayed. Await your callback/iterator processing to retain backpressure. Native onRecord below preserves complete post-readiness records even when no common stream is active. While a common consumer holds a reading, that same native cursor pauses at bounded credit; the independent worker keeps inspecting inventory and retains a bounded backlog. Overflow/deadline closes visibly rather than dropping intermediate readings.

## Native callbacks and explicit endpoint scope

~~~js
import { connectWeartDevice } from 'health-codec-node/weart/session';

const session = await connectWeartDevice({
  model: 'g1',
  macAddress: 'EXACT-NATIVE-MAC-TEXT',
  handSide: 'LEFT',
  endpointRawAccess: true,
  source: {
    targetUserId: 'user-1',
    connectionId: 'session-1',
    deviceId: 'weart-endpoint',
  },
  onRecord: async (record, connection) => {
    await yourBoundedPipeline(record.frame, record.source);
  },
});
const temperature = await session.current('temperature', { maxAgeMs: 0 });
await session.close();
~~~

Callbacks are host-owned functions, never serialized to a worker or accepted from remote setup. onRecord is serial and awaited for every checked post-readiness native frame, including unknown/future records. It gets the complete frame, not a hand-masked/reconstructed response. Do not wait for a future record on the same cursor inside this callback; cached native/current reads are fine. Rejection or callbackTimeoutMs, default 5000 ms, max 300000, closes the source and settles cache waiters. Arbitrary callback code itself cannot be forcibly cancelled. Worker inventory checks and queue limits continue while the parent callback awaits or blocks its CPU. Clean EOF drains the final native batch through awaited observers before closing; explicit cancellation intentionally interrupts pending work.

endpointRawAccess:true is a required host grant for the entire endpoint's raw stream. It is not a per-glove privacy boundary. G1 Tracking embeds both hands, and status/unknown records can contain endpoint-wide information. Selected metric data is projected for the configured hand, while raw keeps the full original record. Do not expose raw records to callers authorized for only one hand. Keep permissions in the host pipeline/server registration. Source labels and reported MAC strings are observations from the trusted native endpoint, not cryptographic/device ownership proof.

expectedDevices defaults to the selected identity only. An endpoint intentionally serving both hands must list both exact identities:{model, macAddress, handSide}. One or two devices are supported with unique MAC texts and hand assignments; ambiguous same-hand routing is rejected. Selected identity must be present unchanged. No address casing/separator rewriting, first-device fallback, implicit model inference or invented missing hand occurs. Middleware/app connectedDevices must match the whole expected set; each required G1/Pro model-status list must match its expected subset. Missing/extra/duplicate/changed MAC/hand/model reports or a sensor stream from an undeclared model/hand fail identity before delivery. Reports are checked independently in worker and parent. Their native timestamps are not treated as correlation IDs, and lack of a new report does not prove that physical inventory remains unchanged.

Non-inventory packets received before readiness are not cached or attributed to the selected glove; preReadyRecordsSkipped reports their count. Only complete validated inventory reports are retained during bootstrap. Native sensor packets themselves lack a MAC, so even post-readiness mapping depends on the last received inventory observation; the protocol cannot prove per-packet physical identity or detect an unreported same-hand device swap. Raw/native endpoint ownership remains the host's responsibility.

Selected mode continuously decodes/checks native messages in the worker, even while the parent is awaiting callbacks. Defaults:discoveryTimeoutMs10000, maxQueuedFrames256, maxQueuedBytes2 MiB, maxRetainedBytes4 MiB, maxPendingReads16. Discovery timeout is 1..300000 ms; queue frame count 1..16384; queued source bytes 1 KiB..32 MiB; retained unique source bytes 1 KiB..64 MiB. Queue and cache budgets count raw source bytes, not a total heap estimate. A credited batch has the independent native chunk/frame/record bounds described below and is not charged as queued backlog. One such batch can be in flight. Partial decoder/native buffers remain separately bounded. Cached native types are limited to the finite known vocabulary; only one unknown events value is retained. No timer/poll is used for cache reads.

The common bridge adds maxBufferedReadings, default 4, max 64, and maxBufferedBytes, default 8 MiB, max 64 MiB. Its retention estimate is 4×raw payload bytes+1024 per reading; larger records may need an explicit budget or the native callback path. Inactive metrics are filtered before credit/timer accounting. Callback/queue limits remain separate. Because the selected owner always has a read pending between callbacks, readTimeoutMs also bounds an otherwise silent selected session; it is not automatic polling or device heartbeat detection.

api.connection() exposes the typed selected native owner, snapshot, current cache methods and diagnostics. api.currentNative, api.sendQuery, api.sendControl and api.controlState provide direct access to that owner's native tools. Native writes follow the explicit control policy above. Selected close results preserve source and transport cleanup outcomes separately.

## HTTP, sockets and host callbacks

The existing shared server uses the same device factory. A trusted host pins endpoint, model, exact inventory, whole-endpoint raw access and optional control policy; the authenticated context supplies source attribution. Remote setup input cannot override them. Native `.api`, socket addresses and recovery remain host-only. Remote commands need an independent explicit allowlist; granting a host output channel does not expose that command over the network. Default registration exposes no commands. A read-only native owner still refuses output even if a host accidentally allowlists it:common commands return `status:'source-error',code:'unsupported'` without positive writes.

~~~js
import {
  exposeHealthDevice,
  startHealthDemoWorker,
} from 'health-codec-node/server';
import { weartDevice } from 'health-codec-node/weart/device';

// In your trusted devices.mjs module,inside the acquisition worker:
export function createDevices(context) {
  const { transport, ...source } = context.source('glove', 'native');
  return {
    glove: exposeHealthDevice(
      weartDevice({
        source,
        model: 'g1',
        macAddress: 'EXACT-REPORTED-MAC',
        handSide: 'LEFT',
        endpointRawAccess: true,
      }),
      {},
      {
        onReading: async (reading, identity) => {
          // Your host-owned consent/storage/business logic;awaited,with exact typed raw data.
        },
      },
    ),
  };
}
// In the host entry,not the factory module:
const host = await startHealthDemoWorker({
  moduleUrl: new URL('./devices.mjs', import.meta.url),
  ownerId: 'owner',
  deviceIds: ['glove'],
  resourceKeys: { glove: 'weart:127.0.0.1/13031' },
  sockets: false,
  allowedOrigins: [],
});
~~~

~~~js
import {
  connectHealthServer,
  healthSocketTransport,
} from 'health-codec/api/remote';

const remote = await connectHealthServer(host.url, { token: host.token });

const glove = await remote.start('glove', {});
const reading = await glove.getAccelerometer({ timeoutMs: 2000 });
await remote.close();
await host.close();
// Optional socket route instead of HTTP:
// connectHealthServer(healthSocketTransport(wsUrl+'/socket',{token}));
~~~

TypeScript callers can supply `connectHealthServer<{glove:ReturnType<typeof weartDevice<'g1'>>}>(...)` for concrete getter/command/raw hints. `RemoteHealthDevice` omits `.api`. The server reauthorizes before egress, binds subject and target user to the session, and awaits `onReading` for successful reads, batch members and demanded stream items. Callbacks may store or forward data under the host's policy; no consent, persistence, sharing or exactly-once delivery is implied. Native `.onRecord` remains a serial awaited callback in a custom host factory. An iterator requests one batch/item at a time; do not let a UI render loop block acquisition callbacks.

For a runnable JSON-configured demo, use `node packages/health-codec-node/examples/weart-server.mjs host-config.json owner-id`. Minimal host config:

~~~json
{
  "device": {
    "model": "g1",
    "macAddress": "EXACT-REPORTED-MAC",
    "handSide": "LEFT",
    "endpointRawAccess": true
  }
}
~~~

The demo snapshots this trusted JSON into its private worker module URL, validates it before starting the host, and reserves the canonical entire endpoint. Editing the file cannot retarget an existing broker. To expose finite feedback, add `device.controls` from the earlier policy example and a separate top-level `"commands":["output","stop"]`; `sendControl` is another explicit opt-in. The JSON demo cannot express functions; use a custom factory for `onRecord`/`onReading` or application logic. It binds loopback, prints an ephemeral local token, starts no acquisition until requested, and loads no optional backend. For browser access, set explicit allowed origins in your host; the CLI permits none by default. The optional socket backend requires explicitly installed `ws`; HTTP uses Node builtins only. Existing `createHealthService.request(auth,sessionId,command)` and `createHealthRequestHandler` adapt the same registry to your HTTP/socket framework without a second device coordinator.

Reserve a resource key for the **entire native endpoint**, shared across both hands, all selected models and all users. Add aliases/proxies to your host's resource policy if they address the same middleware. A worker-local endpoint reservation alone cannot arbitrate separate sessions/processes. On uncertain controlled cleanup, `forced:true` survives in the native lifecycle registry even when no common setup handle was returned or the socket closed normally. `transportForced` reports the narrower worker-termination fallback; `socketClosed` and `workerExited` never certify actuator cleanup. Startup errors carry a non-enumerable typed `.closeResult` when an owner reached cleanup.

The service broker keeps the endpoint quarantined across session-worker destruction and does not expire it into another user session. A local matching `recoverWeartEndpoint` clears only that module realm's incident/native cleanup marker. It cannot clear another worker's or the broker's incident. Following external reset/stop verification, the host must gate future access and replace a quarantined service deliberately; restarting alone is not recovery evidence. Persist this gate externally if it must survive a crash/restart or span multiple hosts. `await host.close()` returns `{forced:true}` if cleanup remained unconfirmed. These are software receipts, not physical observations.

## Connect and process native data

~~~js
import { connectWeartTcp } from 'health-codec-node/weart';

const connection = await connectWeartTcp({
  source: {
    targetUserId: 'user-1',
    connectionId: 'session-1',
    deviceId: 'local-weart-endpoint',
  },
  signal: appLifetime.signal,
}); // native default127.0.0.1:13031;no startup commands or polling
try {
  await connection.sendQuery({
    type: 'DEVICES_GET_STATUS',
    ts: Date.now(),
  });
  for await (const batch of connection) {
    for (const frame of batch.frames) await onNativeFrame(frame, batch.source);
  }
} finally {
  await connection.close();
}
~~~

Install/select the optional health-codec-node package explicitly. This route needs only Node 22+ builtins and health-codec; no vendor SDK, Python, C++, native addon, cloud account or optional backend is installed. Imports are inert; connectWeartTcp starts one worker and one explicitly addressed socket. WEART Middleware/WEART App must already be running and authorized to serve data. This route does not install, start, discover, authenticate or configure it. See health-codec-node/examples/weart.mjs for a runnable passive example. Simulator verification establishes software framing/lifecycle, not actual middleware/device acceptance.

Use ordinary Node package exports, or preserve worker.mjs and its relative module layout when packaging/bundling a host application. The transport owns a separate worker asset, not a single browser-compatible bundle. The core protocol-only entry remains browser-safe and never imports this Node backend.

host accepts an explicit IP literal, defaults 127.0.0.1; port defaults 13031. No DNS, automatic fallback, reconnect, connection replacement, TLS or authentication is invented for the native TCP protocol. Use a local or otherwise trusted endpoint. Source targetUserId/connectionId/deviceId are required caller labels. deviceId labels the endpoint:it does not verify a glove MAC, filter a hand or grant a remote caller access. The stream retains all events from that endpoint, including G1 records spanning both hands. Keep the passive transport within a host-owned pipeline; use the selected owner for inventory/hand guards and never treat an endpoint label as per-glove authorization.

The worker owns socket reads, decoding, queries and deadlines. The main thread receives one batch only when read() is pending, with transferred owned raw buffers and frozen structural/native objects. Typed-array contents remain caller-owned and mutable. One cursor serves read() and the async iterator; concurrent reads reject busy rather than adding subscribers or silently dropping events. Await callbacks inside the loop to apply backpressure. A callback failure or iterator break closes the connection. For custom fanout, storage or HTTP/socket publishing, explicitly connect this cursor to your bounded host pipeline; there is no hidden callback queue.

Each batch includes a one-based delivery sequence, full frames, source, receivedTimeMs and receivedMonotonicMs. Those times describe consumption of the completing socket chunk in the worker, not original network arrival, hardware acquisition or individual sample time. Envelope ts and native data clocks remain unedited. Different workers/processes have different monotonic time origins. A partial frame can span multiple native reads; no earlier chunk time is fabricated for it.

sendQuery accepts only MW_GET_STATUS, WA_GET_STATUS and DEVICES_GET_STATUS with an explicit safe integer ts. It returns acknowledgement:local-tcp-write-only after the socket write callback. Native replies remain ordinary frames through read(); the library does not infer correlation, match echoed timestamps, wait for physical acknowledgement or poll automatically. One pending query can coexist with one pending read. Both the host and worker independently enforce the query allowlist. There is no arbitrary byte writer or start/stop/raw-feed/calibration/heat/force/texture/global control API on this connection. An external authorized owner must already have enabled any desired telemetry feeds.

| Worker policy | Default and range |
| --- | --- |
| connectTimeoutMs | 10,000 ms; 1..300,000, plus bounded worker startup/shutdown fallback |
| readTimeoutMs | 15,000 ms per pending read; 1..300,000; not a session idle timer |
| frameTimeoutMs | 15,000 ms from the first consumed incomplete-frame bytes; 1..300,000; a slow trickle does not renew it |
| writeTimeoutMs | 5,000 ms per local status write; 1..300,000; not a response deadline |
| closeTimeoutMs | 2,000 ms; 1..30,000; parent terminates a worker that fails to exit |
| maxFrameBytes | 1 MiB undelimited payload; 1..16 MiB |
| maxChunkBytes | 64 KiB; 1..1 MiB; must not exceed maxBufferedBytes |
| maxBufferedBytes | 1 MiB checked Node readable-buffer cap; 1 KiB..16 MiB |
| maxFramesPerRead | 1,024 decoded records per native read; 1..16,384 |

The readable high-water mark applies TCP backpressure; every readable event checks the actual JS buffer against its hard cap. OS receive buffers and a temporary native-read overshoot are separate from that cap. The worker retains only the bounded partial frame and native readable buffer; there is no unbounded packet queue. The parent retains at most one outstanding read result in flight and one query receipt; the application remains responsible for results it keeps. Exceeding a payload/record/buffer budget fails the stream visibly rather than returning a partial batch. Frame deadlines also apply while a caller pauses with an incomplete frame; unconsumed bytes do not renew that deadline.

Malformed UTF-8/known messages, capacity, partial EOF, transport errors and deadlines close the endpoint and reject pending work. Clean EOF returns null only after worker exit. Explicit close or AbortSignal cancels pending work and waits for socket/worker cleanup. closedPromise always resolves with reason, forced, socketClosed and workerExited. forced means the parent worker-termination fallback was needed; socketClosed means the worker observed its socket close event. Neither is a physical actuator-stop acknowledgement. close sends no global or actuator stop command, because this passive route owns no output lease. Only this loaded module realm reserves an IP/port until worker exit; IPv4-mapped IPv6 aliases normalize to IPv4. This reservation is not an OS/cross-process lock or ownership proof against another SDK/client.

stats() provides delivery counts, pending lane counts and worker identity without polling IPC; final decoder/query counters appear when terminal status arrives. Strict option/query snapshots reject unknown, hidden, symbol, accessor and explicitly undefined fields without evaluating getters. WeartTcpError.code distinguishes input, busy, aborted, deadline, transport, closed, capacity, format and truncated. Invalid public queries/busy reads reject without disrupting a healthy stream; native stream failures terminate it.

## Read native messages

~~~js
import { WeartDecoder } from 'health-codec/local/weart';

const decoder = new WeartDecoder();
for await (const bytes of appOwnedByteStream) {
  for (const frame of decoder.push(bytes)) {
    const message = frame.message;
    if (
      message.known &&
      message.format === 'json' &&
      message.type === 'RAW_DATA_TD_PRO'
    ) {
      await onSample(message.data, frame.rawBytes, frame.rawText);
    } else {
      await onNativeEvent(frame);
    }
  }
}
decoder.finish(); // rejects an incomplete final record
~~~

The app-owned stream must deliver binary Uint8Array chunks. This example does not create a connection or manage middleware. TCP chunk boundaries are unrelated to records and can bisect UTF-8 characters. The decoder buffers until the actual tilde delimiter, then validates UTF-8 and the message. Multiple records in one chunk and one-byte chunks both work. Empty delimiter records are counted and skipped, matching the SDK's ignorable empty records.

Every successful frame has one authoritative representation: rawText, an owned rawBytes snapshot, and a discriminated message. Original text/bytes exclude the stream delimiter. Known JSON messages retain their original native envelope and unknown fields alongside typed data; no missing values or zero-filled sensors are fabricated. Unknown CSV/JSON message types remain known:false with their fields/native envelope. Use the known and format guards before accessing a specific type's data.

For an already delimited message use decodeWeartMessage(stringOrBytes). Neither the decoder nor that function strips/reformats the original payload. Invalid UTF-8, duplicate JSON keys, unsafe JSON integers, invalid known structure and trailing numeric junk reject visibly. Unknown state/point strings in status logs are retained. Handed sensor packets require LEFT or RIGHT; an invalid hand is never defaulted to LEFT.

## Coverage and model distinctions

All 28 message families in the pinned C++ SDK header are represented: 15 colon-delimited families and 13 JSON families, including 17 outgoing command forms by ID and 11 telemetry/reply families. Both StartFromClient variants use the same ID. The APIs preserve exact native names, including ANNULAR; there is no RING alias.

| Family | Native data preserved |
| --- | --- |
| Tracking | G1 default byte closures for thumb/index/middle/palm on both hands, or TrackType1 byte closures plus thumb abduction. Values remain0..255; absent abduction stays absent |
| TRACKING_BENDING_G2 | Pro per-finger/palm closure and abduction, optional original wrist XYZW quaternion, hand and extra fields |
| RAW_DATA | G1 accelerometer vectors in g, gyroscope vectors in degrees/second and timeOfFlight.distance in millimeters |
| RAW_DATA_TD_PRO | Pro accelerometer/gyroscope on all five fingers and palm. No time-of-flight measurement is invented |
| RAW_SENSOR_ON_MASK | G1 raw/converted NTC temperature and force-sensing scalars. Converted temperature is Celsius; a physical unit for forceSensingConverted was not established by the reviewed declarations |
| MW_STATUS, WA_STATUS | Native status/version/error/warning fields, actuation enabled, connected device MAC/hand list and optional Pro connection/autoconnection/playback/log/mask flags |
| DEVICES_STATUS | G1 battery percentage, charging and per-thimble identity/connectivity/status/errors |
| WEART_TD_PRO_STATUS | Pro MAC/hand, native signal strength, unchanged calibration-date text, master battery/connection/faults, buttonPushed where present, and all node fault/connectivity fields |
| CalibrationStatus, CalibrationResult | Numeric hand encoding0/1, status/result codes. Result0 is success, 1 failure; future codes remain a code with success:null |
| Command/reply records | Start/stop, calibration, raw-data switches, status queries, target temperature/force/texture and their stop commands, plus published C++ exit/disconnect IDs |

Optional blocks can be missing or explicitly null; this distinction is retained. Present vector blocks require their three numeric axes. Pro wrist quaternions retain all four components without normalization or coordinate conversion. Native sensor values and received out-of-range finite scalars are not silently clamped. Pro adcFault is still returned under that name although newer SDK notes describe its magnetometer-fault meaning; tofFault does not prove a ToF sensor exists on Pro.

ts is the unedited message-envelope integer. The SDK serializer uses Unix-millisecond timestamps, but the codec does not invent hardware acquisition time or normalize the middleware's clock. A separate data.timestamp, if present, is retained independently. sensorsCalibDate stays the original ISO text, not a Date object. JSON missing fields remain missing rather than adopting SDK dataclass defaults.

G1 and Pro raw types are distinct. Pro has no declared timeOfFlight or analog force/temperature measurement; unknown future JSON fields are still accessible in the raw native envelope. The shared status payload includes optional fields from both SDK implementations, rather than maintaining divergent public status formats.

## Encode commands without executing them

~~~js
import {
  encodeWeartCommand,
  weartCommandScope,
  weartTextures,
} from 'health-codec/local/weart';

const command = { type: 'MW_GET_STATUS', ts: Date.now() };
const bytes = encodeWeartCommand(command); // complete UTF-8 record ending with tilde
const scope = weartCommandScope(command); // query; classification is not authorization
// An app-owned executor decides whether and when to write bytes.
~~~

WeartCommand supplies rich discriminated hints for the native fields. A DEFAULT start encodes bare StartFromClient. A WEART_HAND start requires an explicit truthful clientType/clientVersion and encodes TrackType1; the library does not impersonate a vendor SDK identity. Acceptance of a custom identity by actual middleware remains runtime testing.

Temperature commands take an SDK level0..1, not Celsius. Force retains its full three-component native vector without invented axes or newton units. The vendor haptic-effect helper normally maps a scalar level to [level, 0, 0]; that is not a measured three-axis force sensor. Texture commands preserve their full velocity vector and volume0..100, with material IDs0..21 or explicit255. weartTextures lists all 22 named material selectors. The vendor helper's scalar texture-speed mapping is [0.5, 0, speed], with speed0..0.5; this low-level encoder does not reduce the native vector to one scalar.

Stop-temperature, stop-force and stop-texture require one explicit hand and point. No bitflag expansion, first-device fallback, implicit stop/start, auto calibration, output timer or channel blending occurs. Global commands—including raw-data switches, calibration, exit/disconnect and Start/StopFromClient—are marked middleware-control. Target actuation/stop commands are target-output. Status queries are query. Encoding validates known own-data fields before producing bytes and rejects unsupported field names/accessors, wrong vector lengths, nonfinite values and delimiter injection in startup identity.

These byte tools are deliberately not an autonomous actuator executor. The public protocol has no documented correlation ID or physical stop/output acknowledgement. A matching incoming command string is not an acknowledgement, and a TCP write callback only indicates software transport progress. Do not label either as physical actuation or stop confirmation.

## Framing, capacity and errors

Defaults: 1 MiB maximum frame, 1 MiB maximum chunk and 1,024 decoded frames per push. Frame/chunk limits are configurable 1..16 MiB; per-push record count 1..16,384. JSON parsing is bounded to 100,000 values and depth 16; known device/status lists are capped at 4,096. The buffer grows geometrically and processing is linear in incoming bytes, with an owned copy per completed record. There is no idle work, polling, per-sample timer or backend import.

Malformed/over-capacity/truncated streams latch failure; create a new decoder for a genuinely new stream. A push that later fails throws rather than returning a partial batch. stats.frames counts successfully decoded records, including earlier records in such a failed push; it is not a delivery/acknowledgement count. Error.rawBytes, when available, contains the bounded offending or unfinished payload. A caller-side wrong input type/shared buffer is rejected before ingestion. finish is idempotent for a clean completed stream, rejects incomplete EOF and prevents later pushes.

The SDK defines an unescaped tilde record separator. Literal tildes inside JSON strings cannot be transported through that framing unchanged; upstream must use a JSON Unicode escape. The parser does not invent a different JSON-aware framing protocol. Valid multi-byte UTF-8 splits are supported without replacement characters; malformed Unicode strings are rejected instead of silently encoded as replacement characters.

## Source audit and next stages

Pinned [Python SDK](https://github.com/WEARTHaptics/WEART-SDK-Python/tree/d8ba11006eb9531a882e9f572c3382b00b29f652), version 2.0.3, and [C++ SDK](https://github.com/WEARTHaptics/WEART-SDK-Cpp/tree/504be299f382b06145dce0260c0b2817e49253b4), version 2.0.2. Source manifest: src/integrations/weart/source.json. Public device guides: [G1](https://weart.it/developer-guide-td-g1/) and [Pro](https://weart.it/developer-guide-td-pro/). No vendor SDK implementation, Python package, C++ library, middleware binary, device recording or credential is redistributed.

The audit found two SDK inconsistencies: default Tracking serialization includes an empty marker while the old parser expects eight unmarked values; texture serialization emits seven fields while its setter asserts six. The independent reader handles the actual emitted tracking forms and the seven-field texture payload. It never copies the SDK's fallback hand, synthetic abduction, malformed-count assertions or dropped unknown JSON fields. Reference checks execute only pinned message serializers/getters in an isolated development package; no SDK client, socket or hardware code is imported.

Completed WEART source stages:

1. Protocol/types/reference baseline — implemented here.
2. Optional Node worker TCP transport — implemented here:passive bounded framed stream, status-query allowlist, independent deadlines, cancellation/EOF/cleanup and opt-in package boundaries.
3. Common selected endpoint/glove handles — stage 3a reads/getters/streams and stage 3b finite authorized output/global controls, worker hold/stop and uncertain-cleanup quarantine implemented.
4. Final source/ownership/server/package review — implemented:28 C++ native IDs and 25 Python IDs reconciled, 17 outgoing IDs, shared native lifecycle retention, whole-endpoint server permissions/quarantine, concrete remote types, HTTP/socket simulators and isolated offline HTTP/control install. Source route matrix and limitations:src/integrations/weart/final-source.json. SDK effect-object mixing is a client helper; callers compose explicit native channel vectors instead of loading vendor helper code. Physical middleware/model/firmware/mobile acceptance remains priority 1, last.

Target commands identify hand/point, not MAC, and G1 Tracking can contain both hands. The implemented selected owner therefore requires explicit whole-endpoint raw access, complete expected inventory and exclusive host control roles before positive writes. These checks supervise reported software state; they cannot prove per-packet physical identity or stop confirmation.

Development checks: build; check-weart.mjs --tests / --bundles; check-weart-reference.mjs with HEALTH_CODEC_WEART_REFERENCE_DIR pointing to the pinned source; check-weart-browser.mjs and check-weart-installed.mjs using the existing explicit host Playwright/TypeScript paths. No check downloads an SDK. Generated numeric spelling can differ from SDK trailing-zero formatting; reference checks compare native field values, while incoming raw text/bytes remain exact.

Transport checks:health-codec-node/scripts/check-weart-tcp.mjs --tests / --imports and check-weart-installed.mjs. Selected/common checks:check-weart-device.mjs --tests and check-weart-device-installed.mjs. Control checks:check-weart-controls.mjs --tests and check-weart-controls-installed.mjs. Independent simulator server threads verify actual stop-wire receipt while the test/UI thread blocks, worker authorization/cancellation, keepalive starvation, global cleanup and incident-specific recovery. They do not contact a vendor endpoint or drive physical actuators. Offline tarball proofs install only health-codec and health-codec-node with no workspace links/optional backends, check concrete consumer types, and run the actual packaged worker/common commands.

Final review checks:check-weart-final.mjs --tests covers12 WEART server/lifecycle cases plus 11 existing server-cleanup/haptic regressions. check-weart-final-installed.mjs verifies actual offline tarballs, strict remote/native declarations and the HTTP-worker → session-worker → TCP-worker route, raw/signed-zero retention, authenticated source, explicit output/stop, denied native globals and clean shutdown without `ws` or a native SDK. Run check-weart-final.mjs without flags for pinned source ID/route/package evidence checks.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Motion · Host session · Node · weartDevice

`health-codec-node/weart/device` · [Type declarations](../../../../health-codec-node/src/weart-device.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `weartDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getGyroscope()` | `result.data.gyroscope` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getDevices()` | `result.data.devices` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('accelerometer', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('accelerometer')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('output', input)` | Check `status` before using the command’s `data`. |
| `await device.command('stop')` | Check `status` before using the command’s `data`. |
| `await device.command('sendControl', input)` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `bufferStats`, `sendQuery`, `sendControl`, `controlState`, `currentNative` |
| `device.api.connection()` | Connection members · `close`, `output`, `stop`, `snapshot`, `current`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof weartDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof weartDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getAccelerometer']>;
type Reply = Awaited<ReturnType<Device['getAccelerometer']>>;
type AccelerometerData = typeof result.data.accelerometer;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'accelerometer'
  | 'gyroscope'
  | 'activity'
  | 'events'
  | 'profile'
  | 'devices'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
