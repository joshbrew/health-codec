# Tekscan movie exports: selected baseline 3/3

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Compact Node workflow](#compact-node-workflow)
- [Browser and custom connectors](#browser-and-custom-connectors)
- [HTTP and socket applications](#http-and-socket-applications)
- [Direct core reader](#direct-core-reader)
- [Native data contract](#native-data-contract)
- [Bounds and efficiency](#bounds-and-efficiency)
- [Evidence and remaining routes](#evidence-and-remaining-routes)

</details>
<!-- end guide navigation -->

`health-codec/files/tekscan` supplies the bounded native reader and typed common device factory. `health-codec-node/tekscan` adds host-pinned readonly file-worker setup. All three selected implementation steps are complete; overall vendor coverage remains partial/contract-gated. [Final model/runtime/resource audit](TEKSCAN-AUDIT.md); [final evidence](../../evidence/audits/tekscan-final-audit.json); historical [selected step 2/3](../../evidence/audits/tekscan-step2-audit.json) and [selected step 1/3](../../evidence/audits/tekscan-step1-audit.json).

## Compact Node workflow

```js
import { tekscanMovieDevice } from 'health-codec-node/tekscan';
import { createHealthApi } from 'health-codec/api';

const foot = createHealthApi({
  foot: tekscanMovieDevice(
    {
      profile: true,
      activity: true,
      pressure: { unit: 'PSI' },
    },
    {
      path: approvedAbsolutePath,
      source: authorizedSource,
      expected: approvedNativeDeclarations,
    },
  ),
}).device('foot');
await foot.start({});

try {
  consumeMetadata(await foot.getProfile()); // Does not advance a frame.
  for await (const r of foot.stream('pressure')) {
    if (r.status === 'ok') consume(r.data.pressure, r.raw);
  }
} finally {
  await foot.disconnect();
}
```

The host fixes the absolute path, target-user/device source, expected version/hardware/sensor declarations and bounds before empty startup. Import and registration open no file or worker. Startup creates one worker using only Node's built-in filesystem/threading tools and the canonical parser. It opens one regular-file handle readonly and checks size, identity and mtime around each bounded range read. No vendor SDK, .NET runtime, optional backend or automatic download is involved.

Physical pressure is an explicit selection with an exact native-unit fence. `pressure: { unit: 'PSI' }` neither calibrates data nor converts units; startup rejects a different unit. For raw-count movies, select `{ activity: true, profile: true }`. The supported pressure-unit declarations are listed by `TekscanPressureUnit`; no blood-pressure, force, contact mask or clinical interpretation is inferred.

`getPressure()` returns `{ source, header, frame, unit, done }` in `data.pressure`, alongside the original `TekscanMovieReading` in `raw`. `getActivity()` returns that entire original reading in both `data.activity` and `raw`; `getProfile()` returns the header in both `data.profile` and `raw`. Projection shares the native frame/cells/header references. Each frame getter advances the same exclusive cursor; use its raw response rather than calling a second frame getter for the same frame. Frame streams stop at finite EOF; requesting another frame after EOF returns a typed `source-error` and closes the exhausted common connection, with no empty polling.

`.api.connection()` keeps the concrete native `read()`, `metadata()`, `source`, `stats()` and `close()` hints. Native `read()` returns null at EOF. `stats()` is a local snapshot of frame-read requests, the single pending slot and worker thread/exit state. Native methods share the same cursor as common getters; use one consumer. Returning a common iterator leaves the connection open for metadata/other explicit use; disconnect owns cleanup.

The worker sends metadata once, then only frame/done responses. Structured clone preserves strings, BigInts, NaN/Infinity and negative zero without JSON number conversion. It necessarily crosses a worker copy boundary; the pressure projection adds no matrix copy or frame history. One operation may be pending, with no background frame reads or per-frame workers. Parent whole-operation deadline defaults to 30s (range1..300000 ms), independently of parser source-read deadlines. Close defaults to 2s (range1..30000 ms); align application/server deadlines with the selected bounds.

`lastCloseResult` distinguishes acknowledged readonly handle/parser closure plus worker exit (`forced:false`) from forced worker termination (`forced:true`). Both receipts report `workerExited:true`. Normal disconnect requests acknowledgment; aborts, active-read cancellation, deadlines and faults may force termination and await actual exit. The close budget bounds the acknowledgment attempt; teardown also waits for worker exit, not a guaranteed physical filesystem latency. `openTekscanMovieFile(options)` is the direct optional Node native opener when a common handle is unnecessary.

## Browser and custom connectors

The core `tekscanMovieDevice(mapping, { connect })` accepts a concrete native connector and preserves its extra methods on `.api`. A browser File/Blob can use the existing core reader without Node:

```js
import {
  openTekscanMovie,
  tekscanMovieDevice,
  validateTekscanMovieOptions,
} from 'health-codec/files/tekscan';
import { createHealthApi } from 'health-codec/api';

const parser = validateTekscanMovieOptions({
  source: authorizedSource,
  expected: approvedNativeDeclarations,
});
const foot = createHealthApi({
  foot: tekscanMovieDevice(
    { activity: true, profile: true },
    {
      connect: (file, signal) =>
        openTekscanMovie(file, { ...parser, signal }),
    },
  ),
}).device('foot');
await foot.start(selectedFile);

try {
  consume(await foot.getActivity());
} finally {
  await foot.disconnect();
}
```

`validateTekscanMovieOptions` snapshots and validates data-only options, source and expected pins before I/O. Custom connectors own their authorization, cancellation and cleanup contract; common readiness fences late startup, checks pressure units, pins source identity and preserves the native header reference. Default reader errors retain the canonical public `TekscanError` identity.

## HTTP and socket applications

Register the Node definition with host-fixed `setup: {}` using the existing [demo server](../../../health-codec-node/README.md). [The Tekscan registration example](../../../health-codec-node/examples/tekscan-devices.mjs) reads host deployment configuration and uses the server's authorized source context. It exposes activity/profile by default; explicitly add a pressure-unit selection when appropriate. Remote startup cannot replace the file/source/pins/bounds. Native filesystem methods are not automatically exposed as remote commands.

Use `connectHealthServer(url, { token })`, `start('foot', {})` and the same getters/streams from browser or Node clients. The demo's request/response and socket surfaces share the existing canonical wire format and object-reference deduplication; no Tekscan-specific HTTP protocol is added. Keep parser/frame limits within the chosen server wire limits. The actual browser HTTP proof checks original cells, clocks, shared frame identity and acknowledged cleanup. Socket routing reuses the existing server; no new Tekscan-specific live socket/hardware acceptance is claimed.

## Direct core reader

```js
import { openTekscanMovie } from 'health-codec/files/tekscan';

const recording = await openTekscanMovie(selectedFile, {
  source: authorizedSource,
  expected: {
    version: approvedExportVersion,
    hardware: approvedHardware,
    sensorType: approvedSensorType,
  },
});

try {
  const metadata = recording.metadata();
  for (let r; (r = await recording.read()) !== null;) {
    consume(r.frame.cells, r.frame.shape, r.frame.rawRows, metadata);
  }
} finally {
  await recording.close();
}
```

`selectedFile` is a browser File/Blob, Uint8Array or caller-owned random-access `BinaryFileSource`. `authorizedSource` supplies the target user, connection, device and transport identity. Expected version/hardware/sensor declarations come independently from the trusted host's authorized configuration. Matching file metadata does not authenticate a participant; do not treat a filename or values read from the same untrusted file as authorization. Expected pins are copied before any I/O, reject accessors/unknown fields and cannot be retargeted by later caller mutation. No filesystem path is accepted by the core reader.

## Native data contract

| Field | Preserved behavior |
| --- | --- |
| `header` | Literal software version, hardware and sensor type; rows/columns; unit; declared frame interval/range. Unknown metadata, duplicate noncritical entries and free-text comments remain in ordered `rawLines`; parsed key/value entries are an ordered list. Duplicate critical declarations reject. |
| `frame.cells` | Flat row-major `readonly TekscanCell[]`, where `TekscanCell` is `number \| bigint \| string`. No transpose, rotation, mirror application, crop or inactive-sensor removal. |
| `B`, blank and unknown tokens | Original literal strings, including spaces. They never become zero, -1 or a fabricated pressure value. A measured numeric zero remains numeric zero. |
| Numeric values | Explicit decimal literals become Numbers; plain integers beyond the safe Number range become exact BigInts. Explicit NaN/Infinity and negative zero remain distinct. Original numeric spelling always remains in `rawRows`; decimal parsing is not an arbitrary-precision decimal representation. |
| Units/calibration/geometry | Original `UNITS`, row/column spacing, sensel area, calibration/equilibration/sensitivity/saturation metadata and mirror flags remain available. No PSI-to-kPa conversion, pressure-to-force calculation, calibration, contact mask or anatomical orientation is inferred. `UNITS raw` remains raw. |
| Timing | Frame number and original header text are retained. An explicitly present native elapsed-seconds field is parsed; missing elapsed time stays missing. `SECONDS_PER_FRAME` does not manufacture timestamps. Wall-clock strings and Raw Sum fields stay original lexical header fields; no UTC/timezone interpretation or new sum is added. |
| `done` / EOF | Frames follow the declared contiguous range. The last frame is final only after the `@@` terminator and bounded EOF check. Thereafter `read()` returns null without more I/O. Missing/truncated/extra data rejects instead of silently shortening the movie. |
| Ownership/errors | One exclusive read at a time. Abort, deadline and malformed input close owned parser state and fence late reads. A caller-supplied file handle remains caller-owned. Errors contain code and line only, not source text, paths or participant data. |

Original line content is preserved; UTF8 decoding excludes a leading BOM and CRLF/LF terminators. Matrix rows are unquoted comma-separated tokens. Header fields after `Frame N` are lexical comma-separated fields, not a general quoted-CSV schema. Graph, table, force summaries, composite/multi-map layouts and arbitrary CSVs are separate formats.

The direct core native connection exposes typed `source`, `metadata()`, `read()`, `closed` and `close()`. The common and Node factories use this same representation. No `.specific`, alternate recording format or deprecated alias is introduced.

## Bounds and efficiency

The shared UTF8 random-access line reader supplies file/line/chunk/deadline bounds and cancellation. Defaults:256 MiB input, 64 KiB line/chunk, 15s source-read deadline; configurable hard caps remain documented in the shared declarations. Tekscan adds 64 KiB header and 8 MiB normalized frame-content budgets, 262144 cells/frame, 1000000 declared frames and 64 code units/token. Configurable hard caps are 1 MiB header, 32 MiB frame, 1048576 cells, 10000000 frames and 4096 code units/token. Each dimension is at most 4096; frame headers contain at most 1024 lexical fields. Oversized lists reject before unconstrained splitting.

One matrix and one next-frame header are retained by the reader; no movie history, derived dense time series, filtering or per-cell workers are added. Header parsing may fetch one bounded byte chunk beyond the header, without parsing a waveform during setup. Blob/custom sources are read in bounded ranges. Uint8Array input is snapshotted once by the shared reader; use a Blob or custom range source for large recordings. These bounds describe owned parsing state, not total process RAM or physical throughput.

## Evidence and remaining routes

The original vendor-authored F-Scan GO manual, document96-26-001 revision1.0/software10.0, shows movie header and matrix examples on printed pages31–32. It supports the field/layout audit; it is not a complete promise about every current FootVIEW export. The separately pinned pressuRe original reader and public fixtures establish two concrete observed layouts: FSCAN software6.33 (205 frames, 60×21, KPa) and ISCAN software6.10I (309 frames, 28×28, raw). Source pins and exact fixture hashes are in the audit. No R code was copied or executed; the new reader does not adopt that reader's status substitution, rotations, sensor removal or unit conversion.

Thirty focused checks pass:15 parser regressions, 7 common/configuration checks and 8 actual readonly-worker/HTTP/lifecycle checks. Strict core and Node consumers check expected inputs, output fields and concrete native hints. Both public fixtures still match the independent reference:514 frames and 500556 cells. Browser Blob/module-worker and browser-to-authenticated-HTTP/file-worker proofs preserve native values and finite completion. An isolated offline core+Node installation exercises the actual worker with no optional backends or workspace links. Public fixtures remain development-only inputs and are not packaged. These are format/transport checks, not current vendor recording, calibration or physical-device acceptance.

Live Pressure Mapping SDK, .FSX Data Reader Toolkit, raw device radio/USB, product-specific APIs and the research TPSS gRPC server remain separate contracts. The reviewed public vendor examples reference calibration/equilibration and potentially mutating methods; they were inspected only. A small research RPC that returns force summaries is not a native matrix stream and is not a substitute for an authenticated SDK contract. No vendor DLL, .NET runtime, SDK example or manual is executed, installed or redistributed here. Exact full declarations, supported versions, error/status, timing, calibration and lifecycle evidence are required before a direct binding. Physical/current vendor acceptance remains priority 1, last.

Primary sources and original-author code are linked in [the machine source audit](../../evidence/audits/tekscan-step1-audit.json), included in the package so installed users retain those references.
