# Recording and export files

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

One authoritative [typed data/raw model](../api/API.md#one-authoritative-data-model) serves applications and the existing wire codec serves persistence. WFDB annotations now share one event batch across browser/Node; source file formats remain boundary codecs.

[WFDB multi-file records](WFDB.md) now have a dedicated explicit header/signal/segment reader and native annotation iterator. Browser/worker-compatible; the optional Node route owns bounded file handles and decoding, with no mandatory WFDB/Python/FLAC dependency. FLAC decoding explicitly selects a host-installed backend.

Structured compact/AHA writing and byte-exact annotation export use bounded streams; the optional Node sink publishes completed files without replacing existing data. [Export workflow](WFDB.md#annotation-writing-and-byte-exact-export).

[BIDS datasets](BIDS.md) expose typed metadata and sidecar provenance through `health-codec/files/bids`, composing with [NIfTI](../imaging/NIFTI.md) and other explicit recording readers without eager payload reads.

All imports are explicit and local. Parsers do not fetch URLs, select participants, upload to Drive, infer a recording owner, unzip archives or execute embedded content. The host binds ownership before persisting an import. Parsed outputs may include identifiers, routes and notes: treat them as data, never diagnostics or executable markup.

| Entry | Coverage | Raw/native preservation |
| --- | --- | --- |
| `health-codec/files/empatica` | E4 sensor CSV; EmbracePlus raw Avro, 30 biomarkers, nine reports, metadata/demographics | Native values/headers/cells, per-sensor clocks, exact bigint epochs, unknown fields and encoded blocks; [guide](../biofeedback/EMPATICA.md) |
| `health-codec/files/avro` | Independent bounded Object Container File reader: writer-schema binary types, null/raw-DEFLATE and host codecs | Embedded schema/text/metadata, bigint long, native record/map fields, encoded compressed blocks; [scope](../biofeedback/EMPATICA.md) |
| `health-codec/files/edf` | EDF16-bit, BDF24-bit, EDF+/BDF+ annotation channels | Signed counts, affine physical calibration, unequal channel rates, exact header/record bytes and TAL text/duration |
| `health-codec/files/resmed` | Selected EDF profiles and lazy bounded card index/header evidence | Original paths, filename groups, native calendars/units/rates/raw channels; no inferred session/UTC or STR settings; [scope](../home-health/RESMED.md) |
| `health-codec/files/xdf` | XDF1 chunk structure, all seven baseline sample formats, clock offsets, boundaries, footers and unknown tags | Exact bigint/string values, source timestamps and explicit presence mask, full metadata XML, owned raw chunks |
| `health-codec/files/health-xml` | Apple Health export.xml, GPX1.1, TCXv2 | Record/point XML trees and exact raw subtree text, source date strings, attributes and extension nodes |
| `health-codec/files/tcx` | Same canonical TCXv2 parser plus finite common activity/HR/cadence/speed/power replay | Isolated entry, typed native/raw XML, explicit missing fields and checked EOF. [I/O and limits](TCX.md) |
| `health-codec/files/xml` | Bounded UTF-8 SAX events and selected subtrees | Namespace-qualified attributes, mixed text/child order, comments/instructions and raw tokens |
| `health-codec/files/fit` | Existing independent FIT reader | See [FIT guide](FIT.md) |
| Cronometer / MyFitnessPal export modules | Existing CSV/JSON acquisition | See [Cronometer](../health-services/CRONOMETER.md) and [MyFitnessPal](../health-services/MYFITNESSPAL.md) |

## Streaming and workers

`health-codec/files/edf-device` also exposes `connectEdf(input,options,signal)` for direct owned header/record access without a common facade. Await `ready`, inspect `metadata()` or pull `read()`, then await `close()` and check its forced receipt. It shares the same source snapshot, whole-operation deadlines, late-open cleanup and finite reader as `edfDevice`; it adds no second parser. The ResMed card index uses this owner for bounded header-only inspection.

```js
import { readRecordingInWorker } from 'health-codec/files/recording-worker';

await readRecordingInWorker(selectedFile, {
  format: 'xdf', // also edf/BDF, apple-health, gpx, tcx, avro, embraceplus; Empatica CSV formats require options.kind
  signal,
  onBatch: async (events) => {
    // Await owner-authorized staging/persistence before granting the next batch.
    await stageForSelectedOwner(events);
  },
});
```

The browser worker is an ESM worker. Its single outstanding batch is acknowledged only after the async consumer finishes. Byte inputs are snapshotted and transferred; a Blob/File is cloned by reference semantics and range-read inside the worker. The default batch holds at most 16 events and stops after an approximate4 MiB output target; one bounded record may exceed that target. Timeout (30 seconds, configurable to 300 seconds), abort or consumer failure terminates the worker, including stalled parsing. No background import or unbounded callback queue runs.

Node can provide `workerFactory` using `worker_threads`. The shared `startRecordingWorker` runtime uses the same protocol. See the [test worker entry](../../tests/fixtures/recording-node-worker.mjs) for a wiring example. `readHealthFile` supplies the same format-selected typed iterator inside a caller-owned worker. The worker loads the requested reader when it starts parsing, and the direct iterator loads it on the first pull.

Direct `openEdf`, `readXdf` and XML functions also accept a `BinaryFileSource`: `{size,read(offset,length,signal)}`. Reads must return exactly the requested owned bytes. Blob inputs need no complete-file copy; Uint8Array inputs intentionally snapshot once. Node hosts can implement this seam with an already authorized `FileHandle`, and must own its close/cancellation. `readXmlStream` accepts a bounded async UTF-8 byte stream such as a file read stream. Returning an iterator early stops further source reads; the host closes its own source.

EDF/XDF defaults:8 GiB file budget, EDF512 signals/1 million samples per record/16 MiB encoded record, XDF256 streams/512 channels/1 million samples and values per chunk/16 MiB encoded chunk/1 MiB string. XML uses 32 KiB source ranges, depth 64, 1 MiB token, 256 attributes, 4 MiB/100,000 nodes per selected subtree. Limits are configurable within explicit hard bounds. Oversized/truncated records fail whole, with a sanitized code/position. Earlier batches are provisional: stage them and mark the import complete only after successful end-of-file. No checksum proves physical measurement accuracy. The Avro/Empatica readers have their own explicit budgets, codec checks and access requirements in the Empatica guide.

## Clocks, shapes and limitations

EDF/BDF start date/time remain local calendar strings. The reader does not supply a century or timezone. Each signal retains its own samples-per-record and rate; different-rate channels are not expanded into one matrix. Numeric physical samples use the four explicit header calibration values and original unit; `physical:false` avoids that allocation. Annotation channels keep packed raw bytes and TAL arrays rather than interpreting those bytes as physiological amplitudes. EDF+/BDF+ record onset comes from the first annotation channel's timekeeping TAL, preserving discontinuities. Unknown record count(-1) is resolved only from complete source length; partial payloads fail. Status channels remain raw signed counts plus bytes; no trigger interpretation is guessed.

XDF sample values are sample-major/interleaved. `format` discriminates exact typed-array/string output; int64 uses BigInt64Array. A timestamp omitted on disk becomes NaN with `timestampPresent=0`; it is never silently reconstructed from nominal rate. Clock-offset chunks retain their collection time and offset in seconds. No synchronization, dejittering, reset repair, interpolation or UTC conversion occurs. Missing footers produce `end.complete=false` and `unclosedStreamIds`; `requireFooters:true` rejects them. Unknown tags are emitted raw; unknown sample encodings, malformed boundaries and corruption fail rather than scanning forward and dropping samples. Compressed XDF/FIT/XML archives require explicit host decompression and its own compressed/decompressed size limits.

Apple's `Record` scalar/category values remain strings alongside original unit/date/source/device text; metadata, correlations, workouts, summaries and unknown top-level subtrees remain available. No daily totals or clinical equivalence are inferred. The internal export DTD may be retained as a declaration by SAX; it is never executed and default attributes are not applied. Entity declarations, external DTDs/references and unknown named entities are rejected. XML supports UTF-8 with ASCII element/attribute names; arbitrary Unicode XML names and schema validation are outside this parser's scope.

GPX projects waypoint/route/track points, elevation, original time text and Garmin TrackPointExtension/v1/v2 HR/cadence/temperature. It preserves container and segment indices. TCX projects Trackpoint position/time/altitude/distance/HR/cadence and ActivityExtension/v2 speed/power. Metadata selectors expose common names/IDs/summary fields; they are not an exhaustive reconstruction of every enclosing track/lap attribute. Each selected point's complete raw XML/tree retains other extensions. Use `readXml` events for full document/root/track/lap metadata or arbitrary namespaces, and retain the original file if exact document-level preservation is required. Missing fields stay omitted; geographic ranges and duplicate known scalar extensions are checked. GPX1.0 and TCXv1 are explicitly unsupported.

Generic CSV/native JSON readers remain structural readers, not a claim of compatibility with every vendor's current exports. No proprietary Libre/Eight Sleep/Cronometer partner schemas are invented; [approval gates](../reference/GATED-INTEGRATIONS.md) remain explicit.

## Evidence

Twenty-five focused parser/worker tests pass, including actual Node workers, all seven XDF formats, 64-bit extremes, one-byte UTF-8 splitting, namespace traps, external-entity rejection, record budgets, backpressure and cancellation. Independent Python struct fixtures exercise unequal channel rates and discontinuous annotations. Actual pyedflib0.1.42-generated continuous EDF+/BDF+ files are also read unchanged. pyedflib independently confirms ordinary EDF/BDF counts; pyxdf1.17.5 independently confirms all seven XDF formats. Those reference tools are isolated in the workspace's temporary directory and are not dependencies. pyedflib does not read discontinuous EDF+, so no independent-library validation is claimed for that mode. Real personal/vendor exports and an actual browser recording worker have not been exercised here.

References: [EDF](https://www.edfplus.info/specs/edf.html), [EDF+](https://www.edfplus.info/specs/edfplus.html), [BioSemi BDF](https://www.biosemi.com/faq/file_format.htm), [XDF](https://github.com/sccn/xdf/wiki/Specifications), [GPX1.1 schema](https://www.topografix.com/GPX/1/1/gpx.xsd), [Garmin TCXv2 schema](https://www8.garmin.com/xmlschemas/TrainingCenterDatabasev2.xsd), [Apple XML export](https://support.apple.com/guide/iphone/share-your-health-data-iph5ede58c3d/ios).
