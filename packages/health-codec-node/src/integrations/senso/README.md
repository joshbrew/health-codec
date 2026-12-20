# Senso: optional selected TCP/UDP owner

![Senso](../../../../health-codec/assets/icons/senso.svg)

`health-codec-node/senso` adds builtin-only Node acquisition to the independent [source protocol toolbox](../../../../health-codec/docs/haptics/SENSO.md). Importing it starts no worker/socket and loads no SDK or optional peer. `connectSenso` opens one fixed package worker and resolves after an actual packet verifies the selected MAC/hand/optional version and fits the owned queue. Stages1–4/4 are implemented,including common reads,opt-in older-driver finite output and the [authenticated server registry](../../../../health-codec/docs/haptics/SENSO-SERVER.md).

For generic handles,register `sensoDevice(options)` from `health-codec-node/senso/device` in `createHealthApi`. The [common device guide](../../../../health-codec/docs/haptics/SENSO-DEVICE.md) covers profile/events/activity,credit streams,typed native `.api`,awaited callbacks,bounded caches and reserved status. `device.mjs` owns that canonical definition;`src/senso-device.d.ts` owns its expected I/O hints. The raw `senso` entry remains independent of the common coordinator.

```js
import { connectSenso } from 'health-codec-node/senso';

const glove = await connectSenso({
  protocol: 'dk3',
  transport: 'tcp',
  remote: { address: '127.0.0.1', port: 53451 }, // Actual configured processing feed.
  selection: { mac: 'aa:bb:cc:dd:ee:ff', hand: 'lh', version: '3.1' },
  source: {
    targetUserId: 'participant',
    connectionId: 'session',
    deviceId: 'left-glove',
  },
});

try {
  for await (const observation of glove) {
    await onFrame(observation.frame); // Await your processing to keep one read credit.
  }
} finally {
  await glove.close();
}
```

Use the actual vendor configuration,not the example address/MAC/version. Start and calibrate the intended glove through the vendor connector/processing software first. This owner does not launch/install vendor programs,guess configuration files,reconnect,change hand/MAC/calibration,or start/stop the vendor's device connection. An external owner enables the feed. MAC/hand/version fields are claims from the selected middleware peer,not cryptographic identity or account authorization. Use a host-controlled endpoint/trusted network;the vendor protocol here is plain TCP/UDP.

The older `protocol:'driver'` has the reviewed TCP client route and pose/gesture data. DK3 additionally has raw IMU/state and UDP JSON. Driver UDP rejects before a socket/worker is created;internal driver synchronization UDP is not assumed to be a client contract. The core encoder remains available for independently documented native use.

## UDP,registration and ping

```js
const glove = await connectSenso({
  protocol: 'dk3',
  transport: 'udp',
  remote: { address: '127.0.0.1', port: 53451 },
  local: { address: '127.0.0.1', port: 0 },
  keepalive: { intervalMs: 400 }, // Explicit:one initial ping,then non-overlapping ticks.
  selection: { mac: 'aa:bb:cc:dd:ee:ff', hand: 'lh' },
  source: {
    targetUserId: 'participant',
    connectionId: 'session',
    deviceId: 'left-glove',
  },
});
```

The official DK3 examples use native `ping` to register/maintain the client. This library invents no universal interval or pong contract:choose an interval appropriate to your configured source. Opt-in intervals are20..300000ms. Pings run in the acquisition worker while application processing/read delivery is paused;they never queue behind a public query. Busy ticks coalesce into `keepaliveSkipped`. An idle ephemeral UDP port cannot be discovered by the peer without registration,so local port0 requires keepalive. For passive UDP,bind an explicit nonzero local port,configure the sender to target it,and omit keepalive;no startup/periodic writes occur.

Both addresses are explicit unicast IP literals in the same family;no DNS,wildcard bind,broadcast,multicast,discovery or default port is selected. UDP admits only the pinned address **and port**. IPv4-mapped aliases normalize for reservations. Foreign peers are counted and discarded before parsing. UDP datagrams are complete JSON packets,never concatenated/reassembled as a stream.

## Original data and clocks

`read(signal?)` returns one `SensoObservation` or null on clean TCP EOF. The same typed observation is emitted by the async iterator. Every observation has the immutable source labels,host sequence,`scope`,the complete original `frame`,and two explicit host clocks:

- `receivedTimeMs`:UDP socket callback wall time,or the wall time at which TCP's completing chunk was consumed.
- `decodedMonotonicNs`:worker `process.hrtime.bigint()` at decode. A queued UDP receipt may precede it;it is not a hardware sample clock.

The native position `data.ts` stays an exact string with its own unknown epoch/units. Original names,MAC case,version,raw UTF8 bytes/text,unknown fields,nulls,zero/negative-zero and all raw IMU tuple slots remain intact. No tuple slot becomes a calibrated gyro/accelerometer value. Frames are parsed once in the worker;owned raw buffers are transferred to the caller and the structured data is frozen again after transfer. Input is never supplied by an arbitrary provider module or worker path.

Selection compares MAC case-insensitively without rewriting source packets. Other known MACs are filtered. The selected MAC with a different hand or required version terminates the session with `identity`. A supplied version must be present/equal on every selected packet;omit it when the source does not publish it consistently (for example older driver gestures). First-readiness identity and queue capacity are checked before returning the connection. `observed` preserves the original first admitted MAC/hand/version;`selection` is the copied host policy. `source` labels route app data and do not assert an authenticated user or physical device ID.

## Backpressure,budgets and callbacks

TCP uses the existing canonical paused byte-port owner. It consumes new chunks only for startup verification or reader demand. A paused app retains at most the configured parsed queue plus the native readable buffer;the OS has separate buffering. TCP framing remains LF/strict UTF8 with independent message/depth/value/frame-count limits. An incomplete frame's timeout counts active input-demand time:trickle bytes do not renew it,and intentional app pause does not consume it. Identity timeout is absolute after socket readiness,including foreign/unknown traffic.

UDP cannot exert backpressure. The existing canonical UDP owner bounds raw datagrams/bytes;the Senso worker continuously decodes/filters them into its independent selected queue. Queue overflow closes visibly with `capacity`;no silent eviction or latest-value substitution occurs. Frame/value/depth limits bound parsed trees;`maxQueuedWireBytes` charges exact original packet bytes,not a promise about JavaScript engine heap size. Long foreign-data loops yield periodically so status/close/timers can run.

| Setting | Default / bound |
| --- | --- |
| Connection/identity timeouts |10s each;1..300000ms |
| Pending read timeout |15s;only while a read is waiting,worker-enforced |
| Incomplete TCP frame |5s active demand time |
| Explicit query write / reserved status |5s /2s |
| Socket/worker close |2s grace,100..30000ms;termination fallback adds at most1s |
| TCP frame / native chunk / readable cap |1MiB /16KiB /1MiB |
| UDP frame |65507 bytes maximum |
| JSON values / depth |65536 /32,maximum1M /128 |
| Parsed queue |1024 readings /1MiB original wire bytes |
| Frames per TCP chunk |min(1024,queue count),never above queue count |
| UDP additional native queue |256 datagrams /1MiB |

All bounds are explicit in `SensoConnectionOptions`. Each worker has a128MiB old-generation heap limit;oversized heap/resource failure is a forced shutdown,not a successful truncated result. One read and one explicit query may be pending. `for await` naturally allows an awaited custom callback,filter or HTTP/socket sink per observation. Breaking iteration closes the connection. No callback fan-out or unbounded application job queue is introduced.

`stats()` reads parent counters/cached native status without IPC. `await inspect()` is one coalesced reserved request that crosses a waiting read;it returns native receive/filter/queue/ping counters and the canonical parser/UDP/readable-buffer stats. It does not poll the device or start a data read.

## Metadata and native tools

Unknown packet types are excluded by default because discovery replies/log-like records may cover the whole middleware endpoint. Set `endpointMetadata:true` only for an actor allowed to read that scope. Such observations have `scope:'endpoint-metadata'`;they never prove selected-device identity or get relabeled as glove measurements. Pre-readiness metadata is excluded. Known foreign-MAC packets remain filtered even in metadata mode. A remote deployment must authorize this broader audience before constructing the source;the [server registry](../../../../health-codec/docs/haptics/SENSO-SERVER.md) supplies explicit per-audience admission.

The selected owner exposes `sendQuery({type:'ping'})`. DK3 `scan`/`adapters` additionally require endpoint metadata opt-in. Driver accepts no query. These are typed native packet tools;the complete pure command encoder stays separately available. Orientation,configure,connect/disconnect,arbitrary bytes and code/module selection are not dispatched by this owner. Older-driver vibration alone has the pinned finite route described below;DK3 output stays gated. Cancellation sends no vendor-global disconnect.

Query receipts report only `local-tcp-write-only` or `local-udp-send-only`,with original type,bytes and host completion time. They are not matched native replies,physical acknowledgement or proof of network delivery. UDP query responses,if any,arrive as independently scoped observations. No vendor effect timing/stop semantics or response schema is invented.

## Explicit older-driver finite output

Set `output:{maxDurationMs,maxStrength,maxSourceAgeMs,stopTimeoutMs?}` at construction for `protocol:'driver'` only. Required host caps are1..65536ms,integer1..10 and1..300000ms;stop timeout defaults1000ms,1..5000ms. Then call `await glove.vibrate({motor:'index',durationMs:150,strength:2})` or `await glove.stopVibration()`. The five source finger names are supported;destination is always the pinned MAC. Without the policy both methods reject `unsupported`. No output is sent during setup. All expected options,receipts and status fields have source-specific hints in `src/senso.d.ts`.

One effect is active at a time. Only admitted pose packets renew worker-monotonic freshness;gestures/metadata do not. Finite-duration and freshness timers run independently of parent reads/callbacks,with no background drain or positive retry. A reserved stop can cross a waiting read. Close/abort/failure orders an own-finger zero-strength stop after any pending positive write,and before socket cleanup. Delayed/failed writes leave sticky uncertainty;terminal output proof is required alongside socket/worker receipts before ownership is released. Parent grace includes two stop bounds;termination never proves actuator stop. Receipts acknowledge only local TCP writes. See the [full common/control guide](../../../../health-codec/docs/haptics/SENSO-DEVICE.md) for setup,ordering,cache and clock limits. Driver-global orientation and DK3 finite effects remain unavailable.

## Ownership,cancellation and shutdown

The parent reserves one transport/normalized endpoint/MAC in the loaded module realm. Different selected MACs may use the same provider through independent connections. Fixed UDP bind exclusivity is additionally enforced by the OS. This is not a cross-process SDK/hardware lock. Configuration is copied before worker startup;changing the caller's options cannot retarget it.

Lifetime abort cancels startup/read/query/socket ownership;operation abort closes the session. Close is idempotent and carries the initiating reason. A run-bound terminal receipt plus actual worker exit0 and observed native socket close are required to release the reservation. Missing/malformed receipts,abnormal worker exit or termination fallback retain quarantine in both the module lease and existing native-session registry. Later stop/reopen is not automatic. No physical device shutdown is claimed by a network-handle receipt. Parent port loss closes the child socket;process exit also owns worker lifetime.

## Runnable pipeline and verification

[`examples/senso.mjs`](../../../examples/senso.mjs) reads a trusted JSON configuration and emits one canonical health-wire observation per line,awaiting stdout backpressure. It is an explicit data export command;redirect output to the intended consumer/file. A normal app can instead await its own callback in the few-line loop above. No demo server/backend is installed by importing the package.

32 focused checks use actual loopback TCP/UDP and workers,plus isolated worker-fault replacements. They cover startup identity,raw IMU/clock/negative-zero transfer,peer/MAC filtering,metadata scope,queries,credit/overflow,read/frame deadlines,cancellation,EOF,iterator close,IPv4-mapped reservation aliases and missing/malformed/hung cleanup quarantine. A real offline core+Node tarball install with no optional peers repeats typed TCP/UDP/worker/raw-wire acquisition. These are synthetic peers,not execution of a Senso driver or physical glove.
