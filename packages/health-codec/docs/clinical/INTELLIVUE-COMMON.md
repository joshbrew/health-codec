# IntelliVue step2: common handles and authorized packet sessions

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Compact device setup](#compact-device-setup)
- [Getter/output hints](#getteroutput-hints)
- [Native API and ownership](#native-api-and-ownership)
- [Worker/server composition](#workerserver-composition)
- [Checks and next](#checks-and-next)

</details>
<!-- end guide navigation -->

**Selected step 2 is complete. [Live sessions](INTELLIVUE-ACTIVE.md) now add explicit
association/negotiation/polling.** This authorized-feed component consumes
an explicitly authorized, already-associated Data Export packet source. It does
not open a native UDP socket or associate with a monitor.
[Evidence](../../evidence/audits/intellivue-step2-common-audit.json).

[Control wire codecs](INTELLIVUE-CONTROL.md) now cover association offers/accepted
options, MDS confirmation and read-only polling bytes. They are separate pure
functions; this authorized-feed session still performs no active monitor dialog.

## Compact device setup

```js
import { createHealthApi } from 'health-codec/api';
import {
  intellivueDevice,
  openIntellivueFeed,
} from 'health-codec/clinical/intellivue';

const monitor = createHealthApi({
  monitor: intellivueDevice(
    {
      heartRate: { kind: 'numeric', physioIds: [0x4182] },
      ecg: { kind: 'wave', physioIds: hostSelectedEcgIds },
      events: { kind: 'attributes', attributeIds: [0x0902, 0x0904] },
      activity: true,
      profile: true,
    },
    {
      connect: (_input, signal) =>
        openIntellivueFeed({
          profile: 'philips-data-export-2015-08',
          contextId: negotiatedContextId,
          mode: 'passive-authorized-packets',
          source: authorizedSource,
          openDatagrams: openAuthorizedPacketPort,
          signal,
        }),
    },
  ),
}).device('monitor');
await monitor.start({});

try {
  const r = await monitor.getHeartRate();
  if (r.status === 'ok') await consume(r.data.heartRate.records, r.raw);
} finally {
  await monitor.disconnect();
}
```

The source identity, negotiated context, ECG IDs, port opener and consumer are host
functions/data. Configure actual physiological IDs for the selected monitor.
Mapping a familiar getter name does not attest a physiological capability.
Host setup/login/device selection can be implemented in the typed connector.
Its Input and concrete returned native type are retained in the device hints.
An unannotated connector defaults to empty setup. Native options, source fields
and selector arrays are snapshotted before acquisition.

## Getter/output hints

| Selection | Common data |
| --- | --- |
| `profile:true` | Parser/source contract snapshot; no packet read or monitor query |
| `activity:true` | Complete `IntellivueReading`; local `data.activity===raw` |
| `{kind:'numeric',physioIds:[...]}` | `records` of native `IntellivueNumeric` values |
| `{kind:'wave',physioIds:[...]}` | `records` of native `IntellivueWave` values with encoded sample bytes |
| `{kind:'attributes',attributeIds:[...]}` | `records` of full native attributes, including alarm and metadata unions |

Each record retains `{contextId,handle,attribute,value}`. Naming context/object
handle remain distinct from the presentation context in the session profile.
Numeric records keep original unit codes, decimal word/mantissa/exponent, NRes and
all quality flags. Waves retain encoded bytes; no scaling, masking, calibration or
sample interpolation is inferred. Alarm records retain native list/entry/text
structures, without clinical severity conversion or patient association.

Records/value/attribute references point into the original frame locally. Raw
source clocks/status and unknown attributes remain available through `raw`.
The canonical wire codec preserves values/typed arrays; object/buffer identity
is not guaranteed after server serialization. No secondary response format is
introduced. See [native metadata](INTELLIVUE-METADATA.md) for all 68attribute IDs.

All selectors can restrict `contextIds` and `handles`. Numeric/wave selectors
require `physioIds` and optionally restrict `attributeIds`; only numeric selectors
accept `unitCodes`. Attribute selectors require `attributeIds`. Every ID list
contains1–256unique unsigned 16-bit integers and is frozen at registration.
Unknown keys, hidden/accessor fields, holes and custom array properties reject.
No custom selector callback executes while native packets are being decoded.

Metric selection can skip unrelated packets; `maxSkippedReadings` defaults 64,
range1–4096 per requested getter. Skips are counted in `.api.stats().ignored`.
For all packets, including remote-operation errors, use `activity`/native `read()`
and fan out afterward. Every non-profile getter advances the same exclusive
cursor. Reading heart rate and then ECG consumes successive matching packets;
it does not replay a prior packet or combine separate acquisitions.

Linked replies remain individual frames. A selected alarm list may be one
fragment; inspect `raw.frame.kind/linked` or use the explicit bounded tracker
when complete packet groups are required. No hidden linked buffer, metadata
cache, background drain or data replay is added by common getters.

## Native API and ownership

```js
const native = monitor.api.connection();
console.log(native.source, native.metadata(), native.stats());
// Choose native.read() or common getters for a capture;do not interleave cursors.
```

Concrete connector extras remain available through `.api.connection()` with
their own types. There is one canonical native surface. A connector must return
the declared source/session metadata and canonical-decoder frames. Foreign
serialized frames must be re-decoded from bytes in the receiving runtime.
Source identity, local progress, presentation context, packet/item budgets, receipt
times and native RO headers are fenced before common projection. Do not mutate
or transfer raw buffers before consuming/projecting the corresponding reading.

`openIntellivueFeed(options)` can also be used directly. Its native handle has
`source,closed,metadata/read/stats/close`. Reading returns one APDU with original
source, optional peer, host `receivedTimeMs` and local `receivedDatagramIndex`.
These receipt/index fields are not device acquisition clocks or loss counters.
`metadata()` is configuration, not a claim about every monitor capability.

The host supplies a `DatagramPort` with `ready,closed,read,close`; its reader must
return one already-deframed packet and a finite receipt time. This is neither a
PCAP parser nor serial deframing nor an automatic association workflow. Port
buffering/peer filtering are host-owned. The feed owns the granted port and uses
the canonical cross-integration lease, deadlines, abort and acknowledged cleanup.
The build references the shared owner once; it cannot acquire a port already held
by Moticon/another integration.

Setup/each read defaults to 15s, max 300s; close defaults 2s, max 30s. One native read is
admitted at a time; `busy` does not cancel it. Malformed/context/budget faults,
abort and deadline close the source. Failed/late setup is fenced. A forced or
unsettled close retains ownership rather than making the source reusable early.
`nativeAcquisitionStopped:false` never asserts the monitor stopped. With no
pending read there is no polling/prefetch timer or packet queue in this adapter.
Consumers/upstream source buffers remain outside the decoder's packet bounds.

## Worker/server composition

Put the same definition in a trusted server device map:

```js
export function createDevices(context) {
  return {
    monitor: {
      setup: {},
      device: intellivueDevice(hostMapping, {
        connect: (_input, signal) =>
          openIntellivueFeed({
            ...hostPacketOptions,
            source: context.source('monitor', 'authorized-packets'),
            signal,
            openDatagrams: openAuthorizedPacketPort,
          }),
      }),
    },
  };
}
```

Use this module with `startHealthDemoWorker`/the existing service adapters. The
host's fixed `setup:{}` overrides client setup input. Remote callers cannot
replace source/binding/authorization by supplying native options. Native methods
are not implicit remote commands; no poll/write command is registered here.

```js
import { connectHealthServer } from 'health-codec/api/remote';

const client = await connectHealthServer(serverUrl, { token });

const monitor = await client.start('monitor', {});

try {
  await consume(await monitor.getHeartRate());
} finally {
  await monitor.disconnect();
  await client.close();
}
```

The existing server runs acquisition in a worker and uses the canonical typed
wire format for HTTP/socket adapters. No new Node backend or dependency is
required. Browser module workers can use the core packet/session/common API
directly, or access the authenticated server. Source authorization and actual
monitor association belong to the host/upcoming native client.

## Checks and next

13 new core tests and 1 new worker HTTP check plus 32focused regressions pass.
Strict hints cover numeric/wave/attribute payloads, typed setup and concrete
native extras. Cross-integration port ownership, deadlines/abort, source/progress/
packet/item-budget drift, selector snapshotting, unrelated packets and cleanup
are checked. Actual Edge worker HTTP and isolated offline core+Node proofs use
synthetic authorized packets; no live monitor or physical compatibility claim.
Independent3072decimal and 128metadata-packet references still pass.

The active association, negotiation, MDS confirmation, polling and shutdown path
now completes selected step 2; see the active guide for accepted capabilities,
source-port continuity, limits and release/abort evidence. This passive-feed
component still performs no native association itself. Step 3 final review is
active. Physical/account acceptance stays priority 1, last; other bedside-family
audits remain queued.
