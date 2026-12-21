# Kistler selected step2/3: common and optional Node routes

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Browser or host connector](#browser-or-host-connector)
- [Explicit channel meanings without copying](#explicit-channel-meanings-without-copying)
- [Connector validation](#connector-validation)
- [Optional readonly Node owner](#optional-readonly-node-owner)
- [Existing server and application hooks](#existing-server-and-application-hooks)
- [Validation and next](#validation-and-next)

</details>
<!-- end guide navigation -->

Current selected baseline: **3/3 complete**. [Final audit](KISTLER-AUDIT.md) and [38-test evidence](../../evidence/audits/kistler-final-audit.json). Earlier step 1/step 2 evidence below is historical. Overall vendor coverage remains partial/contract-gated.

The [observed single-device reader](KISTLER.md) now plugs into the existing
device coordinator and server. Source/layout restrictions are unchanged.
This route reads recordings; live DataServer COM, device-local Ethernet and
additional exports remain separately scoped. [Route evidence](../../evidence/audits/kistler-step2-audit.json).

## Browser or host connector

```js
import { createHealthApi } from 'health-codec/api';
import {
  kistlerDatDevice,
  openKistlerDat,
} from 'health-codec/files/kistler';

const plate = createHealthApi({
  plate: kistlerDatDevice(
    { activity: true, profile: true },
    {
      connect: (blob, signal) =>
        openKistlerDat(blob, {
          profile: 'observed-dll1-planar-f32-le',
          source: authorizedSource,
          signal,
        }),
    },
  ),
}).device('plate');
await plate.start(blob);

try {
  const profile = await plate.getProfile(); // no sample read
  for await (const reading of plate.stream('activity')) {
    if (reading.status === 'ok') await save(reading.raw);
  }
} finally {
  await plate.disconnect();
}
```

`blob`, `authorizedSource` and `save` are application-owned. The same factory
accepts a concrete host connector; all its additional native methods retain
their types on `plate.api.connection()`. Getters are generated only for selected
routes; the readonly native recording API does not promise acquisition controls.
There is one canonical `.api`, no alternate native-tools alias or wire format.

## Explicit channel meanings without copying

Add `force:[{channel:4,unit:'N',axis:'partial-z'}]` only when the application
knows that stored channel's physical meaning. Torque uses a separate explicit
mapping and unit. Mapping does not turn a partial transducer signal into net
force or a calibrated vector; there is no summation, sign change, calibration,
coordinate or unit conversion. The synthetic tests use explicit illustrative
units, not a claim that the DAT header establishes those units.

Force units:N, kN, lbf, kgf. Torque units:N*m, N*mm, lbf*in, lbf*ft.
Channels are zero-based0..7. Empty/sparse/accessor arrays, duplicates, invalid
units, out-of-range channels and overlapping force/torque channels reject before
connection. Descriptors and option data are snapshotted at registration.

`getForce()` / `getTorque()` return the canonical health payload alongside the
unedited native batch in `raw`. Selected data contains:

- `source,header,rowStart,rows,layout:'channel-major',done`.
- `values:Float32Array,finite:Uint8Array,ranges` referencing native batch arrays.
- `channels:[{channel,unit,axis?}, ...]`, immutable explicit host descriptors.
- `stride`, equal to **this batch's rows**, including a shorter final batch.

Index a selected sample as
`values[channels[index].channel * stride + row]`.
The entire eight-channel matrix remains available. Other channels are not
assigned a selected channel's unit. No per-channel deinterleaving/copy is added.
For activity, `reading.data.activity === reading.raw`.

Every getter/stream shares one exclusive finite cursor. Separate getter calls
consume successive batches; use one activity/native batch and fan out aligned
views when multiple signals must represent the same rows. Native reads consume
that same recording cursor. Once common consumption starts, do not interleave
direct native reads: the common progress fence rejects the unexpected skip.
Choose a common consumer or native consumer for an interval.

Finite streams finish after the checked final batch without polling. A direct
getter after EOF returns the coordinator's source-error status rather than an
empty fabricated recording. Returning a stream early releases its consumer
lease but leaves the connection open; `disconnect()` closes it.

## Connector validation

Before common readiness, every expected metadata field is checked against a
canonical decode of the complete bounded raw header. All unknown native words,
reserved bytes and 16-entry arrays remain present. This setup check performs
bounded in-memory decoding, not external reads. Critical identity (including
native source strings, rate/count/layout) is pinned for subsequent batches.

Each batch checks authorized source identity, exact row progress/count/EOF,
channel-major shape, native array lengths and ordinary bounded backing buffers.
All eight file-range descriptors must match the header's planar channel spans
and packed batch offsets. SharedArrayBuffer or oversized backing storage fails
before common projection. Raw bytes remain caller-readable mutable snapshots;
this does not establish an immutable or adversarially authenticated recording.
Late connector completion after cancellation is closed before exposure.

## Optional readonly Node owner

```js
import { createHealthApi } from 'health-codec/api';
import { kistlerDatDevice } from 'health-codec-node/kistler';

const plate = createHealthApi({
  plate: kistlerDatDevice(
    { activity: true, profile: true },
    {
      path: authorizedAbsolutePath,
      profile: 'observed-dll1-planar-f32-le',
      source: authorizedSource,
    },
  ),
}).device('plate');
await plate.start({}); // path/source/mapping/limits are fixed on the host
try {
  await save(await plate.getActivity());
} finally {
  await plate.disconnect();
}
```

Importing/registration creates no worker, file descriptor or backend download.
Only explicit setup/open starts one readonly file worker. Native-only code can
use `openKistlerDatFile(hostOptions)` with `metadata/read/stats/close`.
The same parser options apply; Node adds an absolute path and
`requestTimeoutMs` (default 30s, range1..300s). `closeTimeoutMs` applies to parser
and worker acknowledgment (default 2s, hard 30s). The common factory takes no
external signal at registration; the coordinator supplies session cancellation.

Kistler reuses the AMTI/Tekscan readonly worker transport and regular-file FD
owner. File identity/size/mtime are checked around exact bounded ranges. Eight
channel range reads execute inside one worker operation, not eight parent RPCs
or workers. Metadata crosses once; owned raw/Float32/finite buffers transfer.
The parent attaches its cached header; selected views share those same arrays.
There is one pending worker operation, no sample history or idle polling.

`stats()` is a local snapshot of
`{readRequests,pending:0|1,maxPending:1,workerThreadId,workerExited}`.
Profile reads consume no batches; explicit EOF reads count as requests.
`close()` returns `{forced,workerExited:true,fileClosed}`. Normal close requires
parser/FD acknowledgment and actual worker exit. Forced termination still waits
for exit, but `fileClosed:false` makes no explicit FD-close acknowledgment claim.
Actual OS exit can exceed the graceful budget. The 128 MiB V8 old-generation
setting is not a total-process-RAM guarantee.

## Existing server and application hooks

`health-codec-node/examples/kistler-devices.mjs` exports `createDevices(context)`
for the canonical demo server. Set host `HEALTH_CODEC_KISTLER_FILE` to the
authorized recording; source identity comes from `context.source`. It exposes
activity/profile by default, without guessing physical units. Client setup is
empty and cannot replace host path, source, mappings or limits.

Any trusted server factory can return
`{recording:{device:kistlerDatDevice(mapping,hostOptions),setup:{}}}`.
Applications use existing `connectHealthServer`, getters and streams through
the canonical HTTP/socket interfaces. No Kistler-specific server or alternate
serialization is added. Authorization, origins and native command grants remain
server-owned. Native methods are not automatically remote commands.

Actual browser HTTP checks preserve shared matrix/header references, typed
arrays, native IEEE payloads, source identity and finite completion. They also
confirm host-fixed startup and a denied ungranted native command. Default server
cleanup acknowledges completion. Longer configured budgets/hung hosting-worker
teardown still need the general cleanup-budget/supervision audit; forcing a host
worker down is not independent proof that every descendant has exited.

## Validation and next

33 focused Kistler tests:13 parser, 10 common and 10 Node/HTTP/lifecycle tests.
Strict core/Node consumers cover selected literal units, native extra methods,
concrete worker stats and rejected unsupported setup/getters. Independent public
reference remains500 rows/4000 values/all exposed header fields/exact bytes.
Actual browser Blob and authenticated HTTP proofs plus isolated core+Node
installs cover the packaged workflows. No optional/vendor runtime is installed.

Next step 3/3:final source/model/resource/access/lifecycle audit. Direct COM,
device-local Ethernet, current/multi-device/other exports and calibration remain
separate exact contracts. Physical/model/firmware/platform/calibration/timing
and sustained acceptance remains priority 1, last.
