# AMTI selected baseline: 3/3 complete

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Exact coverage and model boundaries](#exact-coverage-and-model-boundaries)
- [Final hardening](#final-hardening)
- [Resource and lifecycle review](#resource-and-lifecycle-review)
- [Validation](#validation)

</details>
<!-- end guide navigation -->

The observed **BSF105, 968-byte main / 948-byte instrument, little-endian**
recording route is complete for this selected baseline. AMTI overall remains
**partial / contract-gated**. Direct vendor acquisition and additional exports
are tracked separately; physical acceptance remains priority 1, last.

Use [AMTI.md](AMTI.md) for the native reader and [AMTI-ROUTES.md](AMTI-ROUTES.md)
for typed common handles, strided indexing, Node setup and server integration.
[Final evidence](../../evidence/audits/amti-final-audit.json) records sources, limits and checks.
There is one canonical API and wire format; `.api` retains native access.

## Exact coverage and model boundaries

| Route | Coverage | Remaining contract |
| --- | --- | --- |
| Observed NetForce BSF105 | Bounded browser/Node reader, full native headers, original Float64/raw/finite arrays; profile/activity and explicit-unit force/torque | Current exporter/model acceptance and physical provenance |
| BSF100, other header layouts and CSV | Unsupported; reject unknown BSF layouts | Exact versioned grammar, original files and independent vectors |
| GEN-5 USB SDK | Historical SDK1.0 manual and original-author SDK1.3 wrapper audited only | Current binary, headers, calling convention, global ownership, buffer lifetime, status and version pin |
| Optima / optimized portable / other assemblies | No direct acquisition claim | Model-specific channel order, clocks, calibration, settings/readback and runtime contract |
| Earlier serial, raw USB and analog DAQ | No inferred packet decoder or voltage conversion | Exact transport, framing, acquisition and calibration contracts |
| `.bcf`, zeroing and calibration | Not applied by the reader | Exact file/control semantics and host-authorized write workflow |

The historical SDK manual and public reference reader are source evidence,
not proof of a current installed ABI. No vendor code is executed or included.
An instrument model string or unit flag does not prove stored physical units.
The host explicitly assigns each selected force/torque column and unit. No
calibration, SI conversion, coordinate transform or synthesized clock is applied.

## Final hardening

Custom connector metadata must match a canonical decode of its native raw header,
including every expected field, array length, reserved bytes and native string.
Header sizes/counts are checked before allocation. This full comparison runs
once at setup; critical header/source identity and row geometry remain checked
per batch. Raw snapshots remain caller-readable typed arrays, not immutable
recordings. Unknown extra fields receive no inferred native meaning.

Batch Float64, finite and raw views must use ordinary ArrayBuffers, each with
at most 16 MiB backing storage. SharedArrayBuffer and tiny views retaining larger
allocations are rejected. Custom connector failures cannot smuggle diagnostic
text through an invalid error offset. Original NaNs, payload bytes, signed zero
and infinities remain available without numerical reinterpretation.

## Resource and lifecycle review

One exclusive cursor serves all getters, streams and native reads. Profile reads
consume no rows. Common signals refer to the complete interleaved native matrix;
column descriptors select meaning without copying or deinterleaving. Demand
drives bounded batches; there is no background polling or retained sample history.
Do not call separate getters expecting the same rows: read one activity/native
batch and fan it out when multiple views must align.

Default/hard limits:256/4096 rows per batch; 1/16 MiB raw batch bytes;
16/64 instruments, at most 32 channels each; 1M/10M rows;
256 MiB/8 GiB file bytes; 64/256 MiB memory input. Headers are at most 61644 bytes.
The reader checks exact recording size and rejects truncation/trailing bytes.

The optional Node route lazily starts one worker and owns one readonly regular
file descriptor. Metadata crosses once; owned batch buffers transfer. AMTI and
Tekscan share the worker lifecycle owner. One pending request, deadlines, abort
and late completion fences apply. Normal close acknowledges FD closure and
awaits actual worker exit. Forced close also awaits exit but reports
`fileClosed:false` when no explicit close acknowledgment was received.
External core BinaryFileSources remain host-owned.

Parser setup/read deadlines default 15s (hard 300s); Node request deadlines
default 30s (hard 300s). Close defaults 2s (hard 30s); actual OS worker exit can
outlast the graceful budget. The 128 MiB worker V8 old-generation setting is
not a total-RAM bound. File identity/size/mtime checks are not an adversarial
same-size-content immutability guarantee.

The canonical server fixes path, source, profile, mappings and limits on the
host. Browser checks confirm replacement setup cannot override these choices
and ungranted native commands fail. Default server cleanup was acknowledged.
Generic hosting-worker/outer-demo budgets (3s/5s) do not establish cleanup for
every longer close setting or hung native child. Budget alignment and independent
native-child supervision remain named follow-ups; no universal teardown claim.

## Validation

**39 focused AMTI tests**:15 parser, 8 common, 4 final core, 10 Node route and 2 final
Node tests. Related Tekscan worker regressions:10. Strict core and Node consumer
types pass. Actual Edge module-worker Blob and authenticated HTTP-to-file-worker
proofs preserve native values, shared references, finite EOF and command grants.
Isolated core and Node package installs require no optional backend or workspace link.

The independent Python standard-library reference checks all native headers,
1000 rows /6000 values and exact raw bytes against a hash-pinned original public
sample. Its participant metadata and vendor sources stay outside the package.
The original reader is inspected, never executed or copied.

Final checks also cover4096 structural common batches with shared references,
and 8192 synthetic file-worker rows /49152 scalar cells in 64 batches, with one
worker, no idle reads, exact raw-data hash and unchanged source hash. Abort
during an admitted read awaits exit and permits immediate reopen. These are
demand/ownership checks, not a hardware throughput or peak-RAM benchmark.

Next queue target: **priority 8 / Kistler, step 1/3 source audit**. Physical AMTI
model/firmware/platform/calibration/timing and sustained acceptance stays last.
