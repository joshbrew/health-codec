# IntelliVue: selected-peer active observation sessions

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [One selected device](#one-selected-device)
- [Polling and native access](#polling-and-native-access)
- [Periodic waves and multiple sources](#periodic-waves-and-multiple-sources)
- [Maintenance,bounds and shutdown](#maintenancebounds-and-shutdown)
- [Worker/server composition and evidence](#workerserver-composition-and-evidence)

</details>
<!-- end guide navigation -->

The selected step 2 active route is implemented:one fixed UDP source port, explicit
association offer and accepted capabilities, MDS confirmation, typed common reads,
single/extended periodic polling, correlation and bounded shutdown. This is the
2015guide profile, not a claim of compatibility with every model/firmware or
physical/clinical acceptance. The [final model/resource audit](INTELLIVUE-AUDIT.md) completes selected step 3.

## One selected device

```ts
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { intellivueUdpDevice } from 'health-codec-node/intellivue';

const health = createHealthApi({
  monitor: intellivueUdpDevice(
    {
      heartRate: { kind: 'numeric', physioIds: [0x4182] },
      profile: true,
      activity: true,
    },
    {
      mode: 'active-read-only',
      source: authorizedSource,
      association: {
        profile: 'philips-data-export-2015-08',
        minPollPeriodTicks125us: 8000,
        receiveMtu: 1364,
        transmitMtu: 1364,
      },
      polls: [
        { kind: 'single', objectType: 'numerics', attributeGroup: 0x0803 },
      ],
      resultClock: { kind: 'client-monotonic' },
      udp: {
        localAddress: '0.0.0.0',
        localPort: 0,
        remote: {
          address: selectedMonitorIp,
          port: selectedDataExportPort,
        },
      },
    },
  ),
});

const monitor = await health.start('monitor', {});

try {
  await consumeHealthStream(monitor.stream('heartRate'), onReading);
} finally {
  await health.close();
}
```

The source identity, selected monitor IP/export port and callback belong to the
host. The port must be selected from the device/site configuration; the reviewed
profile commonly uses 24105. No network discovery, DNS lookup, alternate port probing,
new account/backend, SDK or device scan starts implicitly. Only Node standard
datagram/network modules are required by `health-codec-node/intellivue`.
The [CLI example](../../../health-codec-node/examples/intellivue-devices.mjs) uses explicit
environment selections. No credentials are embedded.

Setup opens one IPv4/IPv6 UDP socket with a fixed remote IP/port, negotiates the
offer, validates required waveform/extension capabilities, decodes the first MDS
Create and sends its matching confirmation. It then returns idle without polling
or consuming additional packets. This does not assert that one Create describes
the entire monitor configuration:later split/repeated Create events are decoded,
confirmed and returned through the same reading cursor.
`start({})` cannot override host setup, owner, peer, poll selection or clock policy.

IP/port selection is transport attribution, not cryptographic device/patient
identity. `source.deviceId` is a host registration label. IPv6 scope/zone identifiers
are unsupported by this selected-literal route. Verify model, firmware,
data-export enablement and patient/source selection through the device/site
workflow. Native MDS identity/time/quality fields remain available without an
automatic clinical association or unit/scaling interpretation.

## Polling and native access

Use the existing selectors and getters from [the common guide](INTELLIVUE-COMMON.md).
`activity` exposes every received Data Export packet, including heartbeat replies,
Create messages and remote-operation errors. Selected getters skip unrelated
packets with the existing bounded/counting policy. `receivedDatagramIndex` includes
association/Create packets; active metadata supplies `initialDatagramIndex` so the
common handle still detects an interleaved native reader. Source receipt time,
peer address, raw bytes, native clocks, units, quality and encoded waves remain intact.

Full native tools stay on `.api.connection()`:

- `association()` retains accepted native options and the response.
- `initialCreate()` and `mds()` retain the initial packet and latest confirmed MDS.
- `lastControl()` and `lastRemoteError()` retain bounded last-message evidence.
- `stats()` reports wire/poll/keepalive/request/retained-reply counts.
- `read()` uses the same exclusive packet cursor as common getters.
- `close()` returns port and association-release evidence.

Node `.api.udp()` exposes only local endpoint/queue/rejected-peer diagnostics.
Arbitrary datagram writes, Set commands, priority-list configuration, remote SDK
objects and automatic reconnect are not exposed by this read-only adapter.
Native raw buffers retained for MDS/linked coordination must not be mutated or
transferred while in use. Clone explicitly when another worker needs ownership.

## Periodic waves and multiple sources

```ts
const association = {
  profile: 'philips-data-export-2015-08',
  minPollPeriodTicks125us: 8000,
  receiveMtu: 1364,
  transmitMtu: 1364,
  extension: { numericPeriod: 'realtime', waveforms: true },
};
const polls = [
  {
    kind: 'extended',
    objectType: 'waves',
    attributeGroup: 0x0803,
    activePeriodTicks125us: 64000,
  },
  {
    kind: 'extended',
    objectType: 'numerics',
    attributeGroup: 0x0803,
    activePeriodTicks125us: 64000,
  },
];
```

These are option fragments for the same factory; choose actual available groups
and channels for the selected monitor. Up to 8explicit unique object/group plans
share one socket/cursor. Native observations are not broadcast into separate
hidden queues. Stream once and fan out in an awaited callback when consumers need
the same batch. Separate getters consume successive packets.

The first read starts due plans. Single and one-shot extended requests are issued
on demand. Periodic extended plans renew at 75%of their active period only while a
reader is waiting or another read begins. Renewal uses a fresh16-bit invoke/poll
number; old requests remain correlated until their active window plus reply budget
expires. Request IDs are not reused while outstanding. Per-object request rate
is conservatively limited to at least 1 second and the negotiated native period.
Periodic windows must be at least twice that request interval, so renewal is
possible without violating the rate floor. Lower-level pure encoders retain the
full native period range without a scheduler; see [control codecs](INTELLIVUE-CONTROL.md).

Each reply must match invoke/poll number, managed object, action, object type and
attribute group. Extended sequence starts0and advances modulo65536 per complete
reply, including linked packets. The shared bounded tracker checks native
FIRST/middle/LAST/terminal ordering and preserves packet boundaries. Unknown,
stale, gapped or mismatched replies fail visibly. Remote-operation errors remain
raw; the failed plan stops without automatic retry. Linked packet buffers remain
retained only until the group completes; no attributes are merged or re-timed.

## Maintenance,bounds and shutdown

A waiting reader can send the documented lightweight alert/static-context
keepalive (`alerts`, group 0x0811) at half the negotiated association timeout.
There is one pending native reader; maintenance uses a separately bounded writer,
not a second reader or a background data drain. No maintenance runs while a
consumer holds a yielded frame. Idle association expiry closes the local owner;
long pauses therefore require a fresh explicit start after disconnect.

UDP cannot backpressure a monitor. Its owned queue defaults 256datagrams/1 MiB;
overflow closes visibly without evicting a packet. Choose byte/count bounds for
the actual channels/rates. The core owns one packet at a time plus bounded linked
replies; defaults are 32correlation slots, 64 frames per reply, 1 MiB aggregate retained
linked bytes, 5s initial confirmation/linked lifetime, 15s whole setup/read budget
and 2s total close budget. The timeout options have explicit finite maxima.
Long averaged streams may need a larger read budget:the 300s averaged source can
produce periodic replies150s apart. Configure the core session and
`createHealthApi`/server budgets above that interval (maximum 300s), and a larger
remote transport timeout (maximum 330s). Defaults remain unchanged. These are resource controls,
not a lossless-delivery guarantee or an invented sample-loss counter.

The acknowledgment clock policy is explicit: `client-monotonic` uses 125us ticks
since this client session opened, wrapping at the native 32-bit boundary;
`host-supplied` accepts `nowTicks125us()`. Received monitor times are never replaced
or silently converted to UTC. Invalid callbacks/clock values fail closed.

An idle `disconnect()` attempts Release Request/Response before closing the port.
A pending read is canceled with a best-effort Abort and bounded port cleanup.
Caller abort, read/setup deadline, malformed input, queue overflow and failed protocol
confirmation close the owner; they do not silently retry or retarget the peer.
Startup distinguishes `association-refused`, `association-aborted` and `capability`
from malformed data/input errors. An accepted but unusable startup attempts a
bounded Abort before port cleanup. Failed remote plans surface `remote-error`
without retry; their original operation error remains in `lastRemoteError()`.
`associationReleased` is true only for the confirmed release exchange or an
answered peer release request. `forced` records unconfirmed cleanup/association
termination; `nativeAcquisitionStopped` remains false. `discardedDuringClose`
counts packets consumed only while awaiting release, without promising final-sample
delivery. Repeated close shares the same cleanup work. Late I/O remains fenced
by the canonical datagram owner rather than releasing an uncertain port lease.

## Worker/server composition and evidence

The same factory fits the existing `createDevices(context)` registry:
`{monitor:{setup:{}, device:intellivueUdpDevice(mapping,{...options,
source:context.source('monitor', 'intellivue-udp')})}}`. Run that trusted module via
`startHealthDemoWorker`, then use `connectHealthServer(url,{token})` in a browser.
UDP/session work stays on the acquisition host/worker; browser handles use the same
start/getter/stream vocabulary. Peer/owner/clock settings stay in the host registry.
No native control command is remotely granted by default.

The worker supervisor has a configurable `cleanupTimeoutMs` (default 3000 ms,
range100–60000 ms); the default 2000 ms session close fits it. Set this host budget
above a custom `closeTimeoutMs`, with scheduling margin. Close returns a
`{forced:boolean}` receipt; unconfirmed native cleanup remains unconfirmed through
the outer worker and retains the running service's resource quarantine. See the
[final audit](INTELLIVUE-AUDIT.md) for model restrictions and cleanup evidence.

The focused checks cover synthetic packets, actual localhost UDP, authenticated
acquisition-worker HTTP and an actual browser module worker. Offline core+Node
installation verifies optional backends are absent. Types retain concrete native
session/close methods and reject remote peer overrides and arbitrary writes.
Prior independent wire vectors remain applicable. See
[the step 2 active audit](../../evidence/audits/intellivue-step2-active-audit.json) for exact counts/pins.
These tests use no physical monitor or patient capture. The selected baseline's
step 3 model/resource audit is complete; priority 1 physical/account acceptance
remains separate. GE, Dräger and Mindray remain queued within the bedside group.
