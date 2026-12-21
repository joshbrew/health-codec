# AMTI common handles and optional readonly worker

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal Node workflow](#minimal-node-workflow)
- [Explicit force and torque mappings](#explicit-force-and-torque-mappings)
- [One cursor and finite completion](#one-cursor-and-finite-completion)
- [Core/browser connector workflow](#corebrowser-connector-workflow)
- [Optional Node transport and ownership](#optional-node-transport-and-ownership)
- [Server and application integration](#server-and-application-integration)
- [Validation and remaining work](#validation-and-remaining-work)

</details>
<!-- end guide navigation -->

Current selected baseline: **3/3 complete**; see [final audit](AMTI-AUDIT.md).
The step 2/3 route description and 33-test evidence below are historical. Final checks total39focused AMTI tests.

Selected **step 2/3**, reviewed 2026-11-01. The observed BSF105 native reader now
has familiar typed activity/profile/force/torque handles and an optional readonly
Node file owner. [Native format and full metadata](AMTI.md) ·
[route evidence](../../evidence/audits/amti-step2-audit.json). Final model/source/resource audit is next;
physical/vendor-runtime acceptance remains priority 1, last.

## Minimal Node workflow

```js
import { createHealthApi } from 'health-codec/api';
import { amtiBsfDevice } from 'health-codec-node/amti';

const recording = createHealthApi({
  recording: amtiBsfDevice(
    { profile: true, activity: true },
    {
      path: approvedAbsolutePath,
      profile: 'bsf105-968-948-le',
      source: authorizedSource,
    },
  ),
}).device('recording');

await recording.start({});

try {
  const header = await recording.getProfile(); // no sample read
  for await (const batch of recording.stream('activity')) {
    consume(batch.data.activity, batch.raw);
  }
} finally {
  await recording.disconnect();
}
```

`approvedAbsolutePath` and `authorizedSource` are supplied by the host. The source
has `targetUserId`, `connectionId`, `deviceId`, `transport`; participant names in a
recording never establish authorization. `consume` is application code.
Registration validates/snapshots choices without filesystem or worker activity.
Direct runtime setup is empty:extra path, source or configuration fields reject.

The native connection remains on `.api.connection()`:exact `source`, full
`metadata()`, `read()`, local `stats()` and acknowledged/forced `close()` results.
The concrete connector's additional methods remain typed through the core
factory. No alias or alternate native namespace is introduced.

## Explicit force and torque mappings

Only declare physical semantics after verifying the stored values and column
mapping for that recording/setup. For an independently verified recording whose
column2 is stored Fz in lbf and column5 is stored Mz in lbf·in, the mapping is:

```js
const mapping = {
  profile: true,
  activity: true,
  force: [{ column: 2, unit: 'lbf', axis: 'z' }],
  torque: [{ column: 5, unit: 'lbf*in', axis: 'z' }],
};
```

These are host declarations, not defaults for every AMTI file. The native units
flag, channel names or geometry do not silently establish stored units. Force
units are `N`, `kN`, `lbf`, `kgf`; torque units are `N*m`, `N*mm`, `lbf*in`, `lbf*ft`.
No scale, offset, calibration, coordinate or SI conversion is applied. Unsupported
unit strings, duplicate/ambiguous columns and out-of-bounds columns reject.
Column indexes are positions in the flat stored matrix, not inferred instrument
`chans` entries or hardware ordering. Original channel maps remain in metadata.

`getForce()` and `getTorque()` return a typed `AmtiBsfSignal`:

| Field | Expected shape / meaning |
| --- | --- |
| `source`, `header` | Authorized source and complete native header; shared with raw batch. |
| `rowStart`, `rows`, `stride` | Native row offset, count and total native columns per row. |
| `values`, `finite` | The **whole original row-major matrix** and finite flags, shared with raw data. |
| `channels` | Frozen selected descriptors `{column,unit,axis?}`. Only these columns carry the declared meaning. |
| `done` | Last finite batch. |

For selected descriptor `signal.channels[j]`, read a sample as
`signal.values[row*signal.stride+signal.channels[j].column]`. The matrix includes
other original columns; the descriptor's unit does not label those columns.
This strided representation avoids deinterleaving/copying each selected channel.
Raw IEEE payload bytes and the complete original batch remain in result `.raw`.

`getActivity()` returns the entire native `AmtiBsfBatch` without assigning
physical units. `getProfile()` returns the complete native header without
advancing rows. Type hints contain only selected getters and preserve literal
declared units; dynamic optional mappings cannot promise unselected methods.

## One cursor and finite completion

All frame getters/streams and `.api.connection().read()` use one native cursor.
Consecutive force/torque calls read consecutive batches. `getData()` does not
manufacture synchronized results from multiple getter calls. To use multiple
signals from the same rows, read one activity/native batch and fan out that matrix
using your explicit mappings. No second history or implicit replay queue is added.

Finite streams stop after the declared last batch. Returning an iterator releases
the common reader while leaving the native connection open; disconnect owns close.
An explicit getter after EOF returns a closed source-error rather than fabricating
an empty measurement or polling forever. Empty recordings can be inspected through
profile/native metadata and native EOF. Profile never reads sample rows.

The common adapter pins authorized source and critical native header identity
(profile/version, channel/sample counts, data offset, rate/trial length/units flag,
instrument serial/layout/model/count/data-column ranges). Equivalent cloned
metadata is accepted. Batch row progression, shape, typed-array/raw sizes and exact
completion are checked before exposure. These checks validate the connector
contract; they are not calibration or adversarial file-integrity attestations.

## Core/browser connector workflow

```js
import { amtiBsfDevice, openAmtiBsf } from 'health-codec/files/amti';

const definition = amtiBsfDevice(mapping, {
  connect: (blob, signal) =>
    openAmtiBsf(blob, {
      profile: 'bsf105-968-948-le',
      source: authorizedSource,
      signal,
    }),
});
// Register definition with createHealthApi,then start(blob).
```

The core opener now exposes its explicit `.source` alongside `metadata/read/close`.
Custom connectors may offer additional concrete methods through `.api`; late setup,
abort and reader failures use the existing common pull owner. Invalid source,
critical header identity, progress or geometry closes before publishing a common
result. There are no callbacks per sample or browser filesystem-path hooks.

## Optional Node transport and ownership

`openAmtiBsfFile(options)` explicitly opens a native connection without the common
factory. `AmtiFileOptions` contains all core parser options plus absolute `path`
and `requestTimeoutMs` (default 30s, range1–300000 ms). Parser `closeTimeoutMs`
(default 2s, range1–30000 ms) also sets the worker-close acknowledgment/exit budget.
The source/profile/path/limits are fixed before worker creation. Files open
readonly and must be regular files. Descriptor identity, size and modification
time are checked around every bounded range using the existing FD owner.

One lazy worker owns the descriptor and core parser. Fixed metadata crosses the
worker boundary once. Each batch transfers its owned raw, Float64 and finite-flag
buffers, without another matrix structured-clone copy. Header raw views preserve
their shared buffer relationship. Parent-side projections share transferred
arrays; there is no per-column duplication or sample history.

AMTI and Tekscan now share one readonly worker transport for one-pending-request
admission, deadlines, abort, late readiness and actual-exit close. Their parsers,
expected types, metadata and payload decoders remain integration-specific.
Tekscan's existing method/stat names and raw frame behavior remain unchanged.
The worker V8 old-generation limit is 128 MiB, not a total process-RAM guarantee.

Native `stats()` is a local snapshot:
`{readRequests,pending:0|1,maxPending:1,workerThreadId,workerExited}`.
It sends no worker request and adds no polling. `readRequests` counts explicit
batch requests, including a requested native EOF read; profile reads do not count.

`close()` returns `{forced,workerExited:true,fileClosed}`. Normal close awaits
parser/FD acknowledgment and actual worker exit; `fileClosed:true` records that
acknowledgment. Abort, fault, deadline or close during a pending operation can force
termination, still awaited through actual exit; `fileClosed:false` does not invent
an explicit FD-close acknowledgment. The OS exit wait may exceed the graceful
budget. The standalone core reader still leaves an external BinaryFileSource
host-owned and reports `hostSourceClosed:false`.

No vendor DLL,.NET runtime, Python package, SDK download, cloud credential or raw
device protocol is used by this route. Source-file hashes remain unchanged in
readonly tests. Same-size adversarial content changes and physical device access
are not established by filesystem metadata checks.

## Server and application integration

The existing `health-codec-node/server` accepts a trusted factory returning
`{recording:{device:amtiBsfDevice(mapping,hostOptions),setup:{}}}`. Keep path,
identity, mapping and limits on the host. The packaged
`health-codec-node/examples/amti-devices.mjs` reads `HEALTH_CODEC_AMTI_FILE` from
host configuration and exposes activity/profile by default. Client code then
uses `connectHealthServer` and `start('recording',{})` with the same getters and
streams. No alternate wire format or AMTI-specific HTTP server is required.

Authorization, origins and command grants remain server-owned. Native tools are
not automatically remote commands. The actual-browser proof blocks an ungranted
record-deletion command and confirms replacement client path/source/batch values
cannot override host policy. Common/raw matrix/header references survive the
canonical wire's existing object-reference deduplication.

## Validation and remaining work

33 focused AMTI tests:15 native parser, 8 common contract/configuration and 10 Node
file-worker/HTTP/lifecycle tests. Strict core/Node consumer types cover selected
getters, literal units, concrete native methods and unsupported setup. The unchanged
independent public reference covers1000 rows/6000 values/all native header fields
and raw bytes. Actual browser core and authenticated HTTP/file-worker proofs plus
isolated core+Node packages check finite completion and acknowledged cleanup.
The shared-worker refactor also passes10 Tekscan worker tests and its actual
browser HTTP regression. No full-suite rerun or physical/vendor-runtime claim.

Step 3:final model/source/resource/access audit. Direct SDK bindings, current
exporter variants, BSF100/other header sizes, raw serial/USB and calibration `.bcf`
remain separate contracts, as detailed in the original source audit. Physical
device/platform/firmware/calibration/timing and sustained acceptance stay last.
