# Neuroelectrics native NEDF recordings

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal common workflow](#minimal-common-workflow)
- [Exact data and metadata](#exact-data-and-metadata)
- [Framing, limits and validation](#framing-limits-and-validation)
- [Ownership, Node and server integration](#ownership-node-and-server-integration)
- [Evidence and remaining scope](#evidence-and-remaining-scope)

</details>
<!-- end guide navigation -->

The selected Neuroelectrics native-format baseline is implemented: NEDF **1.2
and 1.4 EEG recordings at 500 Hz**, including native motion and optional combined
EEG/stimulation tracks in 1.4. Together with [LSL](NEUROELECTRICS-LSL.md), this
completes direct step 2. The selected direct baseline is **3/3 complete**; the
[final scope audit](NEUROELECTRICS-AUDIT.md) records SDK/control and variant requirements. SDEEG remains specification-required, and
stimulation-only/other NEDF variants remain explicitly unsupported.

## Minimal common workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { neuroelectricsNedfDevice } from 'health-codec/files/neuroelectrics-nedf';

const board = createHealthApi({
  board: neuroelectricsNedfDevice({
    source: host.sourceIdentity,
    open: (file: File) => ({ input: file }),
    accelerometer: true, // Explicitly requires motion in the recording.
  }),
}).device('board');

await board.start(selectedFile);

try {
  for await (const result of board.stream('eeg')) {
    if (result.status === 'ok') consume(result.data.eeg, result.raw);
  }
} finally {
  await board.disconnect();
}
```

All getters/streams use **one shared finite cursor**. Separate EEG/events/motion
calls advance to successive blocks. For synchronized markers use
`neuroelectricsNedfEvents(result.raw)` on the same EEG reading. A completed
recording is not automatically replayed; disconnect/start reopens it. This is
the same finite-cursor pattern as generic EDF, while the existing EASY reader's
getters explicitly replay its first batch.

`openNeuroelectricsNedf(input, options)` is the independent low-level reader.
It accepts a bounded Uint8Array, a Blob/File, or a `BinaryFileSource` with
`size` and `read(offset, length, signal)` returning exactly that range. Its
`header` is immutable metadata, `headerBytes()` returns an owned original
10240-byte header copy, and `blocks({ signal? })` provides independent finite
replay. The low-level reader leaves source closing to its caller.

## Exact data and metadata

The independent implementation follows the pinned vendor
[NEPy reader](https://github.com/Neuroelectrics/NEPy/blob/e0353f9102404a0cf1eef652a887bc0126c10521/nepy/readers/nedfReader.py)
and [current vendor reader](https://github.com/Neuroelectrics-Barcelona-SLU/ne-mcp-eeg/blob/2247448fad44ce5b7723b178cd786834d8c41696/src/ne_eeg_server/readers/nedf.py).
Neither vendor code nor its Python/NumPy dependencies is included or executed.
Both admitted native versions use one canonical API/output structure.

| Field/tool | Expected output and semantics |
| --- | --- |
| `header.version`, `eegChannels` | Original1.2/1.4 version and positional ChannelN labels; repeated labels retained. Montage numbers determine source order, not dictionary insertion order. |
| `header.xml`, `fields` | Exact decoded XML prefix plus all ordered decoded leaf paths/values, including unknown/repeated unknown fields. Attributes and original lexical spelling remain in XML. |
| `headerBytes()` | Owned original10240 bytes including XML terminator/reserved padding. Padding contents are preserved without assuming zero-fill. |
| `header.startTimestampMs` | Original integer header declaration as bigint or null if absent. Original spelling remains in XML/fields. No epoch-zero default. |
| Header native context | Optional device class/ID, software/firmware/communication/step name; declared EEG unit, loss/duration text, filter declarations and typed trigger descriptions. They do not authenticate the wearer or establish applied host processing. |
| `raw.block.bytes` | Owned original complete group bytes for this block; every EEG/motion/stimulation/marker word remains present. |
| `raw.block.eeg` | Ordered signed 24-bit big-endian source words in Int32 arrays, including -8388608/-1/8388607. No automatic calibration or clipping. |
| `raw.block.accelerometer` | Optional original signed 16 triplets in Int16 arrays: one record per 5EEG samples, 100 Hz, explicit first EEG index/stride5. No upsampling, repetition, physical-unit or orientation inference. |
| `raw.block.stimulation` | Optional original signed 24 recorded words, two native records per EEG sample, 1000 Hz. Full channel arrays retained; no inferred current units and no device control. |
| `raw.block.markers` | Original four-byte big-endian words in Uint32 arrays, preserving all 32 bits as in the pinned vendor readers. No signed reinterpretation or float32 rounding. |
| `getEeg()` | `unit: 'adc-count'`, original Int32 rows shared with raw, declared500 Hz, block position/count, clock ID and finite `done`. |
| `getEvents()` / helper | Each nonzero marker word becomes a canonical sample-index event; held codes remain repeated. Zero remains in raw. Trigger descriptions never replace original codes. |
| `getAccelerometer()` | Available only with `accelerometer: true`; positional native channels with `unit: 'device-native-count'`, 100 Hz, first EEG index and stride5. |
| `.api.connection()` | Concrete `ready`, `metadata`, `headerBytes`, `read`, `closed`, `close`. Native header/raw stimulation logs are accessible without invented generic stimulation getters. |

Native physical scales are deliberately distinct from encoded words. Even if
the header declares `EEGUnits: nV`, the stored24-bit words are retained as ADC
counts. If a trusted host has a verified calibration, supply
`calibration: { unit, scale, offset }`. EEG output then adds
`physical: { unit, calibration, channels }` with Float64 values computed as
`count * scale + offset`; original count arrays remain unchanged. Extra storage
is charged against the block budget and nonfinite calibrated results fail.
No default amplifier gain, ADC reference voltage or model-specific current
conversion is assumed.

There are no stored per-sample timestamps in the admitted binary loop. The API
retains counted sample positions and the original header start declaration.
Canonical events use `kind: 'sample'`, the source's nominal 500 Hz and a clock ID
scoped to target user, connection and device. No fabricated UTC array,
resynchronization, clock correction or measured-loss count is produced.

## Framing, limits and validation

The first 10240 bytes contain the XML header. NEDF1.2 uses flat EEG settings;
1.4 uses EEGSettings/StepDetails and optional STIMSettings. Motion prefixes
each group of up to 5EEG samples; each EEG sample then contains its EEG words,
optional two stimulation records and one unsigned marker word. Partial final
groups are retained, including their motion triplet.

Readiness validates required/duplicate fields, explicit version/rate/count,
montage indices and admitted flags, then checks **exact expected file size**.
Truncated or trailing data is rejected before reading payload. Each range read
must return the exact requested bytes; source-size drift/short reads fail.
The final common reading advances to checked iterator exhaustion before
reporting `done`. Empty declared recordings produce no fabricated samples.

Strict UTF8/XML parsing rejects malformed headers, DTD/entities, unsupported
namespaces, unknown versions, additional-sensor ON layouts, unreviewed rates,
stimulation-only mode and contradictory framing declarations. Unknown harmless
metadata is retained. No invalid row/word is silently skipped, repaired or
replaced. Diagnostics contain codes/offsets rather than file paths or header
content.

| Bound | Default / maximum |
| --- | --- |
| Source size | 256 MiB / 8 GiB |
| EEG records | 1million / 1billion |
| In-memory backing allocation | 64 MiB / 256 MiB, checked before snapshotting |
| Native EEG channels | 1..256 parser bound; no model inference |
| Requested batch samples | 1000 / 65535, multiple5; final block may be shorter |
| Raw block plus decoded native arrays | 8 MiB / 64 MiB; physical projections charged additionally against the same cap |
| Source-read retained backing buffer | Checked separately against block cap; at least 10240 for header |
| Canonical events per request | 4096 / 65535; overflow fails visibly |
| Header grammar | 10240 bytes; depth 16, 4096 events, 16attributes per element |
| Owned open/read deadline | 5s / 300s |
| Owned close wait | 2s / 30s; unconfirmed cleanup stays `forced: true` |

Blob/custom inputs stay lazy; only bounded ranges are copied. Input arrays are
snapshotted once. Raw blocks/decoded arrays are owned snapshots, never reused
for later blocks; common projections share those arrays. The parser holds no
decoded history or prefetch queue. Large requested blocks yield to cancellation
every 4096 samples, rather than sending per-sample worker messages. Caller
history, input kept by host callbacks and OS filesystem caches are outside the
listed budgets. This is not a precise total-JavaScript-heap guarantee.

## Ownership, Node and server integration

The common adapter reuses the canonical owned-file lifetime: one operation at a
time, deadline/abort propagation, late-opener cleanup and close-once behavior.
Borrowed mutable file-source objects/owned handles are rejected without closing
their original owner. Fresh immutable-memory openers can replay after disconnect.
Pending I/O that ignores cancellation can outlast the close wait; the receipt
remains unconfirmed and late work cannot publish data. No hidden close retry or
recording/hardware stop claim is made.

For Node use `neuroelectricsNedfFileDevice` from
`health-codec-node/neuroelectrics/nedf` with a trusted absolute `path`, `source`,
optional expected header pins and the same parser/calibration/motion options.
It opens one regular-file handle lazily, checks file identity/size/mtime before
and after each bounded read, and closes that handle on disconnect. The file
owner is shared with Nexus; no duplicate filesystem implementation or backend
installation is introduced.

Register that definition with `setup: {}` in an existing authenticated acquisition
worker. Use `context.source('board', 'file')` for host owner/session attribution.
Remote input never selects a new path, source identity or calibration. Original
Int32/Int16/Uint32/Float64 data, header bigint and XML cross the unchanged canonical
health wire v1. No commands are remotely granted by default.

Browsers use the same core entry with Blob/File/custom range sources, optionally
inside their own module worker. Node file reads use asynchronous built-in I/O;
decoding can run in the existing acquisition worker to keep it off the UI thread.
No SDK, NumPy, filesystem access or worker is installed/launched by core import.

## Evidence and remaining scope

[NEDF audit](../../evidence/audits/neuroelectrics-nedf-audit.json) records28focused checks and strict
core/Node consumers. An independent Python standard-library oracle matches all
2115native words across five original version/track-layout fixtures. A real
browser module worker and actual Node-file/authenticated-worker proof preserve
all tracks, header metadata and finite EOF. The offline two-package proof
installs only core/Node without optional backends, install scripts or workspace
links. No vendor recording, vendor code execution or physical device was used.

Selected implementation does not cover NEDF1.3, stimulation-only, additional
sensor layouts or undocumented rate/encoding variants. Compressed files need
explicit bounded container decoding by the host; no extension-based guessing or
implicit decompression occurs. Existing generic EDF parsing remains separate
from lossless NEDF; [the format audit](../../evidence/audits/neuroelectrics-format-audit.json) records
the vendor's preprocessing/export boundary and SDEEG specification requirement.
Actual model/firmware/calibration/clock/throughput and device acceptance remain
priority 1, last. [Step 3](NEUROELECTRICS-AUDIT.md) records remaining SDK/NIC/control/export
requirements and the final cross-route resource/model audit.
