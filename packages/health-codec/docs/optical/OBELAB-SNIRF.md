# OBELAB scoped SNIRF recordings

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [A few lines in Node](#a-few-lines-in-node)
- [Selection, ownership and cleanup](#selection-ownership-and-cleanup)
- [Expected data and all native tools](#expected-data-and-all-native-tools)
- [Resource boundaries](#resource-boundaries)
- [Format/source dispositions](#formatsource-dispositions)
- [Focused validation](#focused-validation)

</details>
<!-- end guide navigation -->

The [selected OBELAB baseline is 3/3 complete](OBELAB-AUDIT.md), overall partial/access-gated. Its second step adds a host-pinned standard-recording route alongside the observed LSL profile. Core entry: `health-codec/files/obelab`. Optional Node entry: `health-codec-node/obelab/snirf`. Both reuse the existing [SNIRF1.0/1.1 reader](../files/SNIRF.md); there is no second optical response format or proprietary database decoder.

The host supplies an authorized, immutable recording and the exact native SubjectID mapped to its permitted user. Path/group/metadata pins select data; they do not establish account permission or hardware provenance. Manufacturer/model/software tags are checked only when the host supplies their actual observed names and values. No universal OBELAB tag spelling, model channel count, geometry or wavelength layout is invented.

## A few lines in Node

```js
import { createHealthApi } from 'health-codec/api';
import { nirsitSnirfDevice } from 'health-codec-node/obelab/snirf';

const head = createHealthApi({
  head: nirsitSnirfDevice({
    path: approvedAbsolutePath,
    subject: '/nirs1', // mandatory when the file has multiple subjects
    expected: { subjectId: permittedNativeSubjectId },
    batchRows: 256,
  }),
}).device('head');

try {
  await head.start({});
  for await (const r of head.stream('nirs')) consume(r.data.nirs, r.raw);
} finally {
  await head.disconnect();
}
```

Install the optional `h5wasm@0.10.3` peer on the host when using this Node route. Its HDF5 runtime loads inside one owned file worker on start. Import/construction performs no I/O and works without that peer. The core entry instead accepts `open(input, signal)` returning a fresh owned `SnirfRecording`, so a browser or another trusted HDF5 backend can use the same common handle without the Node package. No manufacturer SDK, analysis executable, MATLAB runtime or recording is bundled.

The Node constructor fixes `path`, `subject`, `series`, `expected` and all file/read limits. Runtime setup accepts an empty plain object only. The trusted server registration module [obelab-snirf-devices.mjs](../../../health-codec-node/examples/obelab-snirf-devices.mjs) reads the authorized path/native SubjectID from host settings and registers empty setup. The existing [demo server](../api/SERVER.md) provides HTTP/socket/business hooks; clients cannot replace the file or participant through setup. Native commands are denied by default; any added host command must separately authorize its operation and keep the scoped connection.

## Selection, ownership and cleanup

`expected.subjectId` must exactly equal native `metaDataTags.SubjectID`; no trim, case folding, numeric conversion or first-subject fallback. `subject` is an exact SNIRF group path (`/nirs` or `/nirsN`). A multi-subject file requires that path explicitly. `series` chooses the common optical series when selection is ambiguous. Other optical series belonging to the selected subject remain available through the native tools.

`expected.metaDataTags` optionally pins observed native string tags, for example `{TimeUnit:'ms'}` when that is what the file actually declares. It permits at most 32tags, 1024UTF16code units per value/subject ID and 8192combined units. Pin keys are bounded direct dataset names; SubjectID uses its one canonical `subjectId` option. Accessors, symbol/hidden/undefined fields and non-string tag values reject before opening through the factory. This restriction applies to selection pins; original native metadata still retains its complete declared values/types.

Selection happens after bounded file indexing but before waveform reads. A mismatch raises sanitized `ownership`; ambiguous selection raises `input`. Failure closes the owned recording; unconfirmed cleanup raises `backend` instead of silently reporting disposal. File indexing can inspect metadata for all file groups internally. The public connection exposes only the chosen subject and its dataset descriptors.

The scoped native API also checks each read. Another subject, another subject's series, unlisted dataset paths, prefix collisions and traversal-like requests reject before backend I/O. Native read requests cannot widen the scope established at setup. The scoped subject ID, path lists and dataset allowlist cannot be changed by editing the returned manifest. This is subject-group isolation, not redaction of arbitrary text stored within an authorized subject's metadata.

The shared `scopeSnirfRecording(recording, selection)` and `validateSnirfSelection(selection)` helpers are exported from `health-codec/files/snirf` for other integrations to use the same ownership boundary. The ordinary unscoped SNIRF API retains its original behavior. No parallel response/compatibility format is added.

## Expected data and all native tools

| Surface | Exact data / behavior |
| --- | --- |
| `getNirs({start, count, timeEncoding})` | One bounded canonical `SnirfDataBlock`; `data.nirs` and `raw` refer to the same block locally. Original row-major Float32/Float64 matrices, NaN/zero/negative values, measurement lists and probe metadata are retained. |
| `stream('nirs', request)` | Finite range in `batchRows` blocks. Ends at EOF without pacing, prefetch or polling. Each new getter/stream starts its explicitly requested range; it is not a live acquisition cursor. |
| `.api.connection().manifest` | Native format version, one selected subject's metadata/data/aux/stim paths and scoped original dataset dtype/rank/shape/storage-size descriptors. |
| `readData(subject, series, request)` | Any optical series belonging to the selected subject. Raw/processed/FD/TD/DCS codes, labels, indices, units, gain/power, offsets and extensions remain native. |
| `readAux(subject, series, request)` | Independent auxiliary matrix, name/unit, time vector and original optional `timeOffset`. No optical-clock alignment or fabricated motion quantity. |
| `readStim(subject, series, request)` | Original event/trial matrix, all extra columns and labels. Standard stimulus timing stays in seconds even when optical time uses another declared unit. |
| `readDataset(path, rows)` | Any listed selected-subject dataset, including uninterpreted vendor fields and exact BigInt64 counters. Root `/formatVersion` is also readable; other root/subject data is not exposed. |
| `close()` / `closed` | Existing owned-recording cleanup. The Node close path awaits worker termination; abort/deadline also release owned execution. Native close returns void, not a fabricated hardware-stop receipt. |

Probe and per-measurement metadata retain original values without importing the Lite channel-reference table. A file wavelength is not replaced by a model default. Processed HbO/HbR remain processed quantities with their original labels/units; raw intensity is not converted to hemoglobin. Landmarks and label order remain raw; no automatic anatomy/fiducial mapping is performed. No new proprietary coherence/clinical calculations are added.

Explicit time vectors remain unchanged; standard start/spacing encoding expands only the requested rows and preserves the original pair and `TimeUnit`. Two-row ambiguity requires `timeEncoding:'explicit'` or `'start-step'`. No UTC/epoch/rate is inferred from a file name, measurement date or nominal model specification. Auxiliary offsets and event timing remain separate.

## Resource boundaries

One existing worker handles HDF5 indexing and hyperslab reads. Waveforms are demand-driven and transferred in blocks; the profile adds no full-file read, per-value worker, poller or growing history. Scoping retains bounded selected metadata/path sets, not additional waveform history. Existing limits apply:default 256 MiB/max 4 GiB file size, 16384/65536 entries, 1048576/8388608selected points, 16/64 MiB per native read and 8/32 MiB cached metadata. Node per-operation timeout defaults 30 seconds/max 120 seconds. `batchRows` defaults 1024/max 65536; actual byte/point budgets may impose a lower limit.

These are declared interface/allocation limits, not a total JavaScript/WASM/process-RAM guarantee. Choose batch sizes that also fit the configured server wire budget; oversized replies fail visibly rather than truncate. The host must use an immutable authorized export/copy; no snapshot consistency is promised for a recording concurrently modified by another program. `allowUnknownVersion:true` is an explicit development opt-in, not a future-version conformance claim.

## Format/source dispositions

| Format | Disposition |
| --- | --- |
| Standard SNIRF1.0/1.1 | Implemented through the existing schema/measurement/probe/time/native-extension reader plus selected-subject scope. New route proofs use original synthetic HDF5 files. Real OBELAB exporter/software/model files still need acceptance. |
| Proprietary DB | Requires exact tables/version/storage/endianness, session-owner selectors, clock/units and authorized vectors. A `.db` suffix alone does not establish SQLite or its sensor schema. |
| Native/converted MAT | Requires exact variable/struct/rank/data/marker/unit/clock contracts for each exporter version. A known MAT container alone does not establish physiological layout. |
| Raw XLSX/CSV | The older analysis manual shows export workflows and example sheets. Full headers/sheet relationships/row grammar, units, identity, time/marker/quality and missing-value rules still need a complete checked contract. |
| Processed/MBLL XLSX/CSV | Requires its own processing provenance/labels/units, channel rejection/missing-cell and timing rules. Blank rejected data cannot silently become zero or raw intensity. |

Source anchors:the [SNIRF1.1 specification](https://github.com/fNIRS/snirf/blob/811c16ee730275d196b0ad910157ee632460bd57/snirf_specification.md), the [standard project's exporter list](https://github.com/fNIRS/snirf), the manufacturer's [analysis3.1.0 manual](https://obelab.com/upload_file/down/%5BOBELAB%5DNIRSIT_Lite_Analysis_Tool_Manual_v3.1.0_ENG.pdf), and its [Scan announcement](https://www.obelab.com/info/notice_view.php?nt_idx=107). Advertised export/software capabilities are not substituted for versioned data layouts. The original [OBELAB-related reader issue](https://github.com/mne-tools/mne-nirs/issues/536) is a compatibility caution, not a complete file contract or authorization to infer anatomy.

## Focused validation

Twelve new scope/recording core checks plus 17shared SNIRF core regressions pass. Seven new Node checks include actual HDF5 workers and authenticated worker HTTP; 10shared Node SNIRF regressions cover original synthetic files and licensed public standard examples. Checks cover exact owner/tag snapshots, no waveform reads at selection, other-subject denial before I/O, immutable allowlists, raw/common identity, Float32/NaN/native units, processed labels, independent aux/event clocks, BigInt64 extensions, readonly file hashes, finite EOF, replay, client override rejection and cleanup/error reporting. Current vendor recordings, hardware and clinical acceptance are not claimed. Physical/account acceptance remains priority 1, last.

A real offline tarball install also passes with only `health-codec` and `health-codec-node`, no optional peers or workspace links. The installed core scoped workflow works through an original controlled backend, and the installed Node file import/construction works without loading HDF5. Actual HDF5/HTTP execution is covered separately by the Node checks. Total:47focused checks this increment, plus strict types/build/source/package checks.
