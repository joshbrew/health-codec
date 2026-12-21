# AMTI: observed NetForce recording and SDK source audit

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [AMTI observed NetForce BSF105 recordings](../../src/integrations/amti/README.md)

**External resources** · [Downloads](https://www.amti.biz/support/downloads/)

<details>
<summary>On this page</summary>

- [Compact usage](#compact-usage)
- [Complete expected output](#complete-expected-output)
- [Ownership and resource limits](#ownership-and-resource-limits)
- [SDK and model audit](#sdk-and-model-audit)
- [Validation and next increment](#validation-and-next-increment)

</details>
<!-- end guide navigation -->

Selected **baseline 3/3**, reviewed 2026-11-01. The native BSF105 reader, typed common
handles and optional readonly Node file-worker/HTTP route are implemented.
[Common/native workflow and ownership](AMTI-ROUTES.md),
[historical route evidence](../../evidence/audits/amti-step2-audit.json).
[Final model/resource audit](AMTI-AUDIT.md) and [final evidence](../../evidence/audits/amti-final-audit.json)
record the completed selected baseline and remaining contracts. Physical/vendor-runtime acceptance remains priority 1, last.

[Historical step 1/3 source and validation evidence](../../evidence/audits/amti-step1-audit.json).

## Compact usage

```js
import { openAmtiBsf } from 'health-codec/files/amti';

const recording = await openAmtiBsf(blob, {
  profile: 'bsf105-968-948-le',
  source: authorizedSource,
});

try {
  const header = recording.metadata();
  for (let batch; (batch = await recording.read()) !== null;) {
    consume(batch.values, batch.raw, batch.header);
  }
} finally {
  await recording.close();
}
```

`blob` can be a browser `Blob`, `Uint8Array`, or an explicitly supplied
`BinaryFileSource` with `size` and `read(offset,length,signal)`. `consume` is
application code. `authorizedSource` contains `targetUserId`, `connectionId`,
`deviceId` and `transport`; none is inferred from participant text in a recording.
The reader accepts bytes, not paths, URLs, login tokens or SDK handles.

The exact profile requires little-endian version 105,968-byte main header and
948-byte instrument headers, as observed in a pinned original-author reader and
public sample. Other versions/layouts reject explicitly. This is not a parser
for BSF100, a calibration `.bcf`, an SDK transfer buffer, or device USB/serial data.

## Complete expected output

`metadata(): AmtiBsfHeader` returns the original version/profile, main header,
all instrument headers, total channel count, declared sample count, data offset
and complete raw header bytes. It never consumes data. Full native field names
and I/O notes are available in the generated type hints.

| Header | Preserved native fields |
| --- | --- |
| Main | Size, platform/instrument counts, name/test date/date of birth, weight, height, sex, trial number/length, zero/weight methods, delay/trigger/pre/post settings, trigger value, rate, protocol/test/comment/trial/examiner strings and native units flag. |
| Each instrument | Size, serial/layout/model, channel count, true/data start/end indexes, length, width, XYZ offset, all 32 sensitivity/channel/gain/excitation/acquisition-range/zero entries, 16 coordinate entries, inter-platform XYZ distance, timing fields, rate, trigger/end values. |
| Raw | Prefix plus every header byte, including reserved areas, string tails and unused vector entries. Instrument/main raw views share the owned full-header buffer. |

Native text decodes exact Latin1 through first NUL, without trimming, reordering
names or interpreting dates. Parsed objects/vectors are frozen. Raw byte
snapshots are caller-readable and not a mutable source of parser dimensions;
callers should retain them unedited when preserving provenance.

`read(): Promise<AmtiBsfBatch|null>` returns:

| Field | Meaning |
| --- | --- |
| `source`, `header` | Explicit authorized identity and shared complete native header. |
| `rowStart`, `rows`, `shape` | Zero-based row offset, count and `[rows,totalChannels]`. |
| `values` | Flat row-major `Float64Array`, native stored values without transforms. |
| `finite` | One byte per value:1 finite, 0 nonfinite. Values themselves remain intact. |
| `raw` | Owned little-endian data bytes with exact IEEE754 payload bits. |
| `done` | This batch ends the declared finite recording. Later reads return null without I/O. |

Negative zero, NaN, infinities and original float bits remain available. No
calibration, sensitivity/gain application, SI conversion, coordinate transform,
COP computation, inactive-channel removal or channel reordering occurs. All 32
native vector slots are preserved rather than sliced to the total data count.
Multiple headers advance sequentially; the reader does not reuse the first
header's offset for later instruments.

The main `units` flag is retained as metadata. The original reader reports
stored imperial values even when the display flag is metric; it also applies
automatic SI/geometry conversions. Those transformations are not adopted.
Physical force/torque units require a separate exact declaration, not an assumed
six-channel order or display flag. The native reader does not assign measured
force semantics; the common `getForce()`/`getTorque()` handles require explicit
verified stored-column/unit declarations, as documented in the route guide.

Sample count is the exact integer product of native trial length and rate.
Fractional/nonfinite products reject rather than being rounded. File size must
exactly match all headers plus rows×channels×8; truncation and trailing data
reject. Declared rate/trial dates never manufacture row timestamps or UTC.

## Ownership and resource limits

The implementation reuses the canonical binary-range and owned-file-session
helpers for deadlines, abort, busy/late-completion fences and close. There is one
exclusive demand cursor, no idle polling, background history, worker per sample,
or native/runtime installation. It is safe to run in a browser module worker.

| Option | Default | Hard limit / interpretation |
| --- | --- | --- |
| `batchRows` | 256 | 1–4096; also reduced to fit maxBatchBytes. |
| `maxFileBytes` | 256 MiB | At most 8 GiB. |
| `maxMemoryBytes` | 64 MiB | At most 256 MiB; checked against the entire backing allocation before snapshotting a Uint8Array. SharedArrayBuffer input rejects. |
| `maxBatchBytes` | 1 MiB | 256 bytes–16 MiB; must fit at least one complete row. |
| `maxInstruments` | 16 | 1–64; each selected header has 1–32 channels. |
| `maxRows` | 1million | 0–10million. |
| `timeoutMs` | 15s | 1–300000 ms per setup/read operation, including header reads. |
| `closeTimeoutMs` | 2s | 1–30000 ms for acknowledged internal cleanup. |

Headers are bounded by 972+948×instrumentCount bytes. Batch raw bytes, decoded
Float64 values and finite flags coexist; these bounds do not claim a total RAM
cap or bound data retained by application code. Uint8Array input snapshots once;
Blob/custom sources stay lazy. Exact source size and range lengths are checked
around reads. A custom source returning a small view over an excessive backing
allocation rejects before copying. This does not prove adversarial same-size
content immutability or cross-process exclusive file ownership.

`close()` returns `{forced,hostSourceClosed:false}`. An external source remains
host-owned; the parser never invokes its close method. Abort/deadline cancels
parser work and forwards the operation signal. An uncooperative source may
outlive the close budget; `forced:true` does not claim it was physically closed.
Overlapping reads return `busy` without disturbing the admitted reader.

`AmtiError` exposes a sanitized `code` and byte `offset`; errors never contain
participant names, native text, paths or recordings. Codes include input, format,
unsupported, capacity, truncated, aborted, deadline, transport, busy and closed.
Unknown host errors become transport failures.

## SDK and model audit

The manufacturer's current [download page](https://www.amti.biz/support/downloads/)
offers a USB SDK request route. A public [vendor-authored SDK reference](https://amti-japan.com/link/Gen%205%20Programmers%20Reference.pdf)
is available:June 2010, version 1.0,126 pages, hosted by AMTI Japan. The document's
configuration/data tables and native buffer contract were visually checked.
It is not silently treated as the current Optima SDK ABI.

The historical SDK describes process-global DLL setup/device selection, 6/8-field
Float32 formats, 16 datasets per signal conditioner, interleaved device order,
native counters/trigger state, unit/configuration controls and explicit shutdown.
Header/error/configuration/calibration and buffer lifetime contracts must be
pinned together before a direct optional binding is enabled. Float32 counters
must remain Float32 values; they are not exact UInt64 clocks.

The original-author [AMTIUSBDeviceWrapper1.1.2 source release](https://pypi.org/project/AMTIUSBDeviceWrapper/1.1.2/)
targets SDK1.3 and was inspected without installation/execution. Its referenced
GitHub repository was unavailable. Unbounded draining loops, destructor autosave,
implicit initialization and mutable pointer/ctypes internals are not adopted.
The version 1.0 manual and version 1.3 wrapper are distinct evidence; neither
establishes the exact current installed DLL, calling convention or Optima modes.

GEN-5, Optima/OPT-SC, optimized portable plates, older serial products, analog
transducers and treadmill/multiplate assemblies remain separate contracts.
The [manufacturer FAQ](https://www.amti.biz/support/faqs/) distinguishes Optima's
amplifier-applied calibration from a generic6×6 matrix. `.bcf` configuration,
fully conditioned analog scaling and BSF recordings are not interchangeable.
Existing motion-capture forwarding is likewise separate from direct AMTI USB.

## Validation and next increment

15 focused tests and strict public consumer types cover complete native shapes,
multi-instrument offsets, raw IEEE words, limits, EOF, source ownership, busy reads,
abort/deadline, truncation, unknown layouts and inert data-only configuration.

A pinned original public recording was independently decoded with Python stdlib
pack4 structures:1000 rows×6 channels, 6000 values, every native header field and all
header/data bytes compared. Actual browser module-worker Blob tests and isolated
core-only offline packages verify public imports, types/raw values and finite EOF.
No original reader, wrapper, vendor DLL or calibration routine was executed.
Source documents and original recordings remain development-only and are not
packaged. Exact commits, Git blobs, SHA256 values and scope are in the audit JSON.

Step 2 implements common activity/profile and explicitly declared force/torque
handles, optional readonly Node file ownership and authenticated server routes.
Direct SDK/native and other exporter variants require their own complete pinned
contracts. Final model/resource/access audit follows; physical acceptance last.
