# Senso common device API

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Familiar getters,original data](#familiar-gettersoriginal-data)
- [Callback and reader lifecycle](#callback-and-reader-lifecycle)
- [Finite older-driver output](#finite-older-driver-output)
- [Cache and memory](#cache-and-memory)
- [Common server hooks and remaining review](#common-server-hooks-and-remaining-review)

</details>
<!-- end guide navigation -->

![Senso](../../assets/icons/senso.svg)

**Stages1–4/4 are implemented.** `health-codec-node/senso/device` exports the canonical `sensoDevice` definition over the existing selected Node TCP/UDP owner. Generic profile/events/activity, getters/streams, native tools and application callbacks share that one connection. Older-driver finite vibration is explicitly opt-in; DK3 timing/stop contracts remain gated. The [pinned server/audience/resource review](SENSO-SERVER.md) supplies optional authenticated hosting and checked cross-session ownership.

```js
import { createHealthApi } from 'health-codec/api';
import { sensoDevice } from 'health-codec-node/senso/device';

const api = createHealthApi({
  glove: sensoDevice({
    protocol: 'dk3',
    transport: 'tcp',
    remote: { address: '127.0.0.1', port: 53451 },
    selection: { mac: 'aa:bb:cc:dd:ee:ff', hand: 'lh', version: '3.1' },
    source: {
      targetUserId: 'participant',
      connectionId: 'session',
      deviceId: 'left-glove',
    },
    onObservation: async (observation, { signal }) => {
      await yourPipeline(observation, { signal });
    },
  }),
});

try {
  const glove = await api.start('glove');
  const profile = await glove.getProfile();
  const motion = await glove.getActivity();
  const raw = glove.api.currentNative('raw_data');
  // Or:for await(const value of glove.stream('events')) await consume(value.raw);
} finally {
  await api.close();
}
```

Use the actual already configured vendor feed and selected identity. DK3 UDP uses the same options as [`connectSenso`](../../../health-codec-node/src/integrations/senso/README.md), including explicit local bind and optional ping. Driver TCP uses `protocol:'driver'`. No additional worker, SDK, backend download, background reader or vendor control starts at construction. Registration is inert; the shared coordinator starts the pinned source during setup. Setup accepts only an optional startup signal, not replacement peers, identity, source labels or metadata permissions.

## Familiar getters,original data

| Handle | Behavior and raw output |
| --- | --- |
| `getProfile()` | Cached protocol/transport, host source labels, selection, observed identity, endpoint and optional latest native state observation; no read/query |
| `getEvents()` / `stream('events')` | Every next admitted observation, including explicit endpoint metadata when enabled; `data.events` and `raw` reference the same observation |
| `getActivity()` / `stream('activity')` | Next selected pose, raw IMU or driver gesture packet; `data.activity` is the original `raw.frame.packet`. State/metadata are skipped with a bounded skip count |
| `command('status')` | Reserved source/cache/cleanup status plus the original native diagnostic snapshot; crosses a pending read/callback |
| `command('vibrate',request)` | Driver only; requires a construction-time output policy and fresh selected pose. Returns a local TCP write receipt |
| `command('stopVibration')` | Driver only; reserved own-effect stop crosses a held common read/callback |
| `.api.connection()` | Complete original typed `SensoConnection`, including native `read`, query, inspect, stats and close tools |
| `.api.currentNative(kind)` | Latest consumed selected observation for that source kind, or null. No read/query/history |
| `.api.inspect()` | Original reserved native snapshot, not a sensor query |

Source-specific type hints retain DK3 raw IMU/state versus driver gesture offerings. A driver connection cannot dispatch DK3 queries; its cache does not advertise raw IMU/state kinds. Profile/state hints retain original calibration numbers, zero values, optional fields and scoped observations. Clock strings and `decodedMonotonicNs` remain separate and exact. No sensor units, axes or calibrated accelerometer/gyro samples are inferred from raw tuple slots, so those generic metric getters are not advertised.

These getters consume successive observations; they are not simultaneous snapshots of several metrics. `getProfile` and `currentNative` explicitly read caches. Use `getData`/the usual coordinator handles where appropriate, and preserve source timestamps when joining successive packets. The source owner has one native reader credit:do not mix `.api.connection().read()`/native iteration with active common reads. Native query/status tools can run alongside them under their existing allowlists.

## Callback and reader lifecycle

`onObservation` runs only when common data is consumed. It sees each observation before common projection, including skipped state/metadata when a caller requests activity. It is not called during setup/profile/cache reads and never runs inside a native socket callback. One invocation is awaited before the next common pull; there is no parallel callback queue or prefetch. Observe the supplied signal for cooperative cancellation. Throwing records `callback`, sanitizes exception text and closes the owned source. Cancellation can release the read without waiting for an uncooperative callback promise.

The factory primes exactly one verified observation for setup/profile and retains it for the first common read. That packet is not duplicated or silently consumed. Ordinary stream return releases the common reader while retaining the session for later getters; disconnect closes it. Native clean EOF terminates a stream without a fabricated final sample. Cached selected data remains available after clean EOF until disconnect. Native failure/lifetime cancellation invalidates the token and clears samples; reserved status retains the failure/cleanup receipt. A startup-only signal is detached after setup; the configured lifetime signal remains effective.

## Finite older-driver output

```js
const api = createHealthApi({
  glove: sensoDevice({
    protocol: 'driver',
    transport: 'tcp',
    remote,
    selection,
    source,
    output: {
      maxDurationMs: 500,
      maxStrength: 3,
      maxSourceAgeMs: 1000,
      stopTimeoutMs: 500,
    },
  }),
});

try {
  const glove = await api.start('glove');
  await glove.command('vibrate', {
    motor: 'index',
    durationMs: 150,
    strength: 2,
  });
  // The worker stops it automatically;an earlier stop is explicit:
  await glove.command('stopVibration');
} finally {
  await api.close();
}
```

The [older vendor driver protocol](https://github.com/sensodevices/sdk-docs/blob/master/docs/net_protocol.md) documents target MAC, five named fingers, integer duration0..65536 ms, strength0..10 and strength-zero early stop. This managed interface requires positive duration1..host cap and strength1..host cap; it pins the target MAC and permits one active named finger. `thumb`, `index`, `middle`, `third`, `little` are the only managed motor names. No numeric alias, arbitrary native packet, HMD orientation, global configuration or target override is accepted. Read-only setup sends no control packet.

All three policy caps are required:duration1..65536 ms, strength1..10 and source age1..300000 ms. `stopTimeoutMs` defaults 1000 ms, range1..5000 ms. Construction snapshots the policy; setup/HTTP payloads cannot grant or raise it. DK3 rejects this policy before creating a worker because its effect IDs have no verified finite stop/duration mapping.

Only a selected, admitted **position** packet establishes pose freshness. Gestures, unknown metadata and cached application calls cannot renew it. The worker checks host decode-monotonic age before dispatch and stops an active effect at duration or source-age expiry, whichever comes first. New consumed poses can renew freshness but never extend the finite duration. A pose arriving after an expired freshness deadline cannot revive that effect. There is no background source drain:continue consuming pose readings for a long session. These clocks establish host processing age, not hardware sample age or a hard real-time deadline across OS/process suspension.

The worker owns the effect and stop timers, including while the parent callback/thread is busy. Manual stop is a reserved common command; native `vibrate(request,signal?)` and `stopVibration(signal?)` are available on `.api.connection()`. Ordinary positive commands retain the coordinator's ordinary operation order; stop/status cross a held read/callback. Stop addresses only this owner's active finger, and returns `stopped:false` when none is active. It is not a broadcast stop for another process or vendor application.

Positive writes are never retried. Stop waits for any pending positive write to settle before ordering a strength-zero packet. Each settlement/zero write has a bounded deadline. Close, abort, parse/identity loss and parent-port shutdown attempt that same own-effect stop before closing the socket. Parent shutdown grace includes up to twice the stop bound plus socket-close grace. A delayed/failed positive or zero write makes uncertainty sticky; later settlement/cleanup cannot erase it. Missing/uncertain output receipts keep the module lease and native lifecycle registry quarantined even if socket close/worker exit is observed. Worker termination cannot supply a successful stop receipt.

Receipts report **local TCP write completion only**, not a vendor reply, physical acknowledgement or calibrated effect strength. Native status exposes `output` with active request/start monotonic time, latest pose time, attempt/stop counts, last stop and uncertainty. The close receipt retains that snapshot. Physical/runtime acceptance remains priority 1, last. Host-pinned server command/resource/audience admission is covered by the completed [hosting guide](SENSO-SERVER.md); the generic test server does not grant remote output by default.

## Cache and memory

The default cache keeps one observation per native kind, charging at most 2 MiB of original wire bytes. Use `cache:{maxWireBytes}` (32 bytes..32 MiB) or `cache:false`. Replacements are counted, not history; endpoint metadata is never cached. A byte-cap violation closes the source visibly, including before readiness if the primed frame cannot fit. Disabling the cache leaves getters/streams active; `currentNative` then returns null and profile has no state sample. `maxSkippedReadings` defaults 64, max 4096, so requesting motion from a state-only feed cannot create an endless hot discard loop.

The frame/tree is frozen; its raw bytes are an owned mutable view. A cache/read can reference the same owned observation. Copy bytes before editing them when you need an unmodified cached view. The cache's wire-byte count is distinct from JS heap size, source/native queues, framing limits and HTTP/socket response limits. The original [connection budgets](../../../health-codec-node/src/integrations/senso/README.md) remain in force.

## Common server hooks and remaining review

The definition works with the existing `exposeHealthDevice`, HTTP/socket workers and remote getters. The earlier common-read tests use a status-only test registry. The completed [Senso server registry](SENSO-SERVER.md) now pins exact subject/target audiences, source attribution, metadata/output grants, setup and resource quarantine. Generic native `.api` remains host-only; custom local callbacks can use the existing registration hooks.

The complete pure native command encoder remains separate from the allowlisted finite driver methods. DK3 effect labels/IDs do not establish a universal finite duration or scoped stop contract; that route remains source-gated. No calibrated/electrical or physical stop guarantee is invented.

The canonical shared `health-codec/api/pull` entry serves this device without importing BLE/serial registrations. The existing registration entry reexports the same function and callback error class; there is one runtime pull implementation. The current66 Senso checks cover15 output, 34 acquisition/fault and 17 common/framework cases. They include worker timers during parent blocking, pose expiry, late-pose fencing, ordered stops, delayed/failed writes, sticky uncertainty and missing/uncertain terminal-receipt quarantine. The earlier 22 shared pull/callback checks remain recorded. Strict native/common hints and an offline two-package install repeat actual common read/control TCP workflows while blocking optional backends/unrelated radio imports. Vendor runtime/hardware acceptance remains deferred.
