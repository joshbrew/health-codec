# Kistler selected baseline: 3/3 complete

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Source and model boundaries](#source-and-model-boundaries)
- [Final validation hardening](#final-validation-hardening)
- [Data,compute and ownership audit](#datacompute-and-ownership-audit)
- [Evidence and practical limits](#evidence-and-practical-limits)

</details>
<!-- end guide navigation -->

The bounded **observed single-device DAT** baseline is complete: native reader,
typed common/native handles, optional readonly Node worker and canonical server
workflow. Kistler overall remains **partial / contract-gated**. Current vendor
acquisition and additional exports remain named follow-ups. Physical acceptance
remains priority 1, last. Next queue target: **priority 8 / Novel live access**.

[Native I/O and exact layout](KISTLER.md), [common/Node workflow](KISTLER-ROUTES.md)
and [final evidence](../../evidence/audits/kistler-final-audit.json) are the implementation references.
There is one canonical `.api` and server wire format.

## Source and model boundaries

| Route/model context | Implemented coverage | Remaining requirement |
| --- | --- | --- |
| Original DLL1 single-device DAT, 9286AA reference string | Explicit `observed-dll1-planar-f32-le`, 8planar Float32 channels, full raw/native header, exact EOF | Current exporter/model and physical provenance acceptance |
| Original BioWare17 multi-device DAT | Explicit unsupported reference; no silent first-device truncation | Complete record/table/device-boundary grammar and independent vectors |
| Other/current/serialized DAT | Unsupported shapes/extra data reject | Exact versioned grammar, original files and exporter acceptance |
| BioWare ASCII, DIFF/INF, MARS exports | Audited as separate export routes | Complete original files, metadata/units/clocks/status/processing contracts |
| DataServer2873A, USB DAQ/digital systems | Manufacturer COM route identified; no live binding | Exact type library/runtime/bitness/apartment and acquisition/ownership contracts |
| Device-local Ethernet APIs | Primary integrator points to model-local API documentation | Actual endpoint/stream schemas, authentication, sequence/clocks/loss and controls |
| Analog, calibration, zeroing, coordinate/COP processing | Not inferred or applied | Explicit DAQ/voltage/calibration/settings/readback and host-authorized control contracts |
| QTM/Motive relay | Processing/version boundaries identified | Exact relay data/provenance, not relabeled raw vendor acquisition |

The marker2 is an observed prefix, not asserted to be a documented version or
device count. Table shape1×3, channels8, duplicate native counts/rate and exact EOF
define the selected layout checks. A model string cannot attest hardware.
The original BTK reader is marked experimental; it is inspected, never executed,
copied or installed. It negates sample values and skips native fields; those
transformations/truncations are not adopted. Vendor manual, original recordings
and external source files remain outside the package. Source hashes and exact
commits remain in the historical and final evidence.

## Final validation hardening

Custom connector setup validates every expected metadata field against a
canonical decode of the complete bounded raw header. The raw view is captured
once for that decode. This setup check preserves all native words, strings,
reserved bytes and 16-entry scale/range vectors without assigning undocumented
physical meaning. Raw typed-array contents remain mutable caller snapshots.

Per-batch critical identity now uses fixed slots. Table dimensions must have
two entries; device strings must have exactly three entries, each at most 255
characters. Validation does not spread or iterate connector-supplied strings.
Oversized arrays reject before expansion and custom iterators are never invoked.
This bounds validation work; it is not a sandbox for arbitrary host JavaScript.

Authorized source, critical header, count/rate/layout, exact row progress/completion,
matrix shape and all eight original planar ranges remain fenced per batch.
Raw/Float32/finite views require ordinary bounded buffers. The full metadata
comparison runs at setup; this does not claim every noncritical field is
re-decoded per batch or that metadata/raw bytes are cryptographically immutable.

## Data,compute and ownership audit

One exclusive cursor; profile consumes no rows. All common projections retain the
entire original planar matrix and native range/header references. Stride equals
the **current batch's rows**, including a shorter final batch:
`values[channel * stride + row]`. No selected-channel copies, deinterleaving,
sign change, unit conversion, calibration, COP/net-vector derivation, resampling or
timestamp synthesis is added. Explicit host unit mappings describe stored
channels; they do not convert partial transducer signals to a net vector.

Default/hard limits:256/4096 rows per batch; 1/16 MiB raw batch budget;
1M/10M rows; 256 MiB/8 GiB file budget; 64/256 MiB memory-input backing budget.
The complete header is capped at 64 KiB before each header range/allocation.
Eight-channel row geometry and the row limit further restrict effective file
size. Input shared buffers and tiny views retaining oversized memory are rejected.
Demand controls acquisition; no polling, prefetch or retained sample history.

The optional Node adapter lazily creates one worker and owns one readonly regular
file descriptor. Eight exact channel ranges execute inside one admitted worker
operation. Metadata crosses once and owned data arrays transfer. Kistler shares
the AMTI/Tekscan readonly worker and FD lifecycle owners. Path/source/profile,
mappings and resource limits are fixed on the host before empty client startup.
External core BinaryFileSources remain host-owned.

Normal close requires parser/FD acknowledgment and actual worker exit. Forced
close also awaits exit but reports `fileClosed:false` without an explicit FD
acknowledgment. Parser/read deadlines default 15s, Node request30s, hard 300s;
close defaults 2s, hard 30s. OS exit can exceed the graceful budget. The 128 MiB V8
old-generation worker setting is not a total-process-RAM guarantee. FD
identity/size/mtime checks do not prove adversarial same-size content immutability.

The browser/server proof confirms authentication, host-fixed startup, shared
native references, finite EOF and denied ungranted commands. Default server
cleanup acknowledges completion. Generic host-worker/outer-demo budgets3s/5s
do not prove teardown for all longer close settings or hung descendants.
Cleanup-budget alignment and independent child supervision remain explicit
follow-ups. No universal server/native process cleanup claim is made.

## Evidence and practical limits

**38 focused Kistler tests**:13 parser, 10 common, 3 final core, 10 Node route and 2
final Node tests. Strict core/Node consumer types cover selected getters, literal
units, concrete native extra methods, worker stats and unsupported setup/getters.
Actual Edge module-worker Blob and authenticated HTTP proofs preserve raw IEEE
payloads, nonfinites, signed zero, native source, shared references and finite EOF.
Isolated offline core+Node installation requires no optional backend/workspace link.

The independent Python stdlib reference compares every exposed native header
field, 500 rows/4000 values and exact original sample ranges against pinned DLL1.
No original vendor/BTK code is executed. The multi-device reference rejects.

Final tests cover4096 structural common batches with shared arrays and exact
planar offsets, plus 8192 actual file-worker rows/65536 scalar values in 64batches,
using one worker, no idle requests, exact reconstructed raw hash and unchanged
source hash. Full reconstruction is a test-only allocation; production retains
no history. Abort during an admitted read waits for exit and permits immediate
reopen. These are demand/data/lifetime checks, not a hardware throughput or
peak-RAM benchmark. Physical model/firmware/platform/permission/calibration,
timing and sustained acceptance remains priority 1, last.
