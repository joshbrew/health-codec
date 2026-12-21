# Open-LIFU native exports and logs

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Native document coverage](#native-document-coverage)
- [Canonical source format and exact numbers](#canonical-source-format-and-exact-numbers)
- [Binary references stay explicit](#binary-references-stay-explicit)
- [Common workflow and text logs](#common-workflow-and-text-logs)
- [Limits,workers and packaging](#limitsworkers-and-packaging)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/serial.svg" width="28" height="28" alt="Open-LIFU protocol family">

The `health-codec/files/openlifu` entry imports native planning/database JSON and operational text without opening a device, filesystem, network connection or planning runtime. It is separate from [live serial access](OPENLIFU-SERIAL.md). [Final scope](OPENLIFU-AUDIT.md) · [source manifest](../../src/integrations/openlifu/exports-source.json).

```js
import { parseOpenLifuExport } from 'health-codec/files/openlifu';

const run = parseOpenLifuExport('run', selectedJsonText);
console.log(run.native.success_flag, run.native.note);
console.log(run.raw); // Exact original text,not reserialized JSON.

const session = parseOpenLifuExport('session', sessionSnapshotText);
console.log(session.native.targets, session.native.array_transform);
```

The caller supplies text and an explicit document kind. The parser does not detect authenticity, ownership, a patient identity or an applicable firmware/model from filenames. `native` retains known typed fields and unknown JSON extensions. Missing fields remain missing; null, false, empty strings and empty lists remain distinct. Known fields are shape-checked when present. A partial document can therefore be inspected without inventing Python constructor defaults; this is not validation that a plan is executable or approved.

## Native document coverage

| Kind | Native content |
| --- | --- |
| `run` | ID/name, nullable success flag, note, session ID and solution ID |
| `session` | Subject/protocol/volume/transducer links, original date strings, array transform, targets/markers, attributes, virtual-fit results and tracking transforms/approval flags |
| `protocol` | Pulse/sequence, roles, native method records, simulation setup, parameter/target constraints, analysis and virtual-fit options |
| `solution` | Protocol/transducer metadata, native array nesting, pulse/voltage/sequence, foci/target, date/description, approval flag and optional encoded simulation result |
| `subject` | ID/name and native attributes |
| `user` | ID/name/description, native roles and password-hash field; metadata import does not perform login or grant permissions |
| `volume` | Database volume ID/name and native data filename |
| `photoscan` | ID/name, model/texture/material filenames and native approval flag |
| `transducer` | Element indices/pins/geometry/sensitivity, units/frequency, attributes, model filenames, standoff matrix, crosstalk fields and module inversion flags |
| `index` | Exactly one native index list key, plus unknown extensions |

The index keys are `protocol_ids`, `user_ids`, `subject_ids`, `transducer_ids`, `session_ids`, `run_ids`, `volume_ids`, `solution_ids`, `photoscan_ids` and `reference_numbers`. Order, duplicate IDs and empty lists are preserved. There is no replacement index schema, automatic directory crawl or inference of missing records.

Nineteen source model field sets contain 146 declared fields, all represented in the exported types. Dates stay strings; transforms retain their own units and dimensions; no timezone, coordinate, sensitivity or unit conversions run. Pulse fields retain Hz/AU/seconds and sequence fields retain seconds/native counts. No range, clinical or approval interpretation is imposed. Native roles/approval flags are source metadata and do not authorize an operation.

Method records (`focal_pattern`, `delay_method`, `apod_method`, `seg_method`) are extensible native JSON with typed common fields. Unknown class-specific parameters are retained, but this importer does not instantiate those classes or claim to implement their algorithms. Native ndarray nesting is preserved without reshaping; no sampled sensor stream is synthesized from delays, apodizations or simulation data.

## Canonical source format and exact numbers

This reads the pinned Python serializers' canonical output, not `from_dict` migration paths. Run session/protocol snapshots (`*_session_snapshot.json`, `*_protocol_snapshot.json`) use the same `session`/`protocol` readers. Session `targets` and `markers` are canonical lists. An obsolete session `volume` attribute is rejected as the pinned source rejects it; `volume_id` remains the native field. No aliases, field renaming or default injection are added.

Python `json.dumps` can emit `NaN`, `Infinity` and `-Infinity`; these tokens remain JavaScript numbers, including signed zero. Unsafe lexical integers become `bigint` rather than silently rounding; integer fields such as sequence counts and element pins expose `number | bigint`. Raw text preserves every original token and whitespace. Other JSON users in health-codec stay strict: nonfinite handling is explicitly enabled only at this source boundary. Duplicate keys, invalid Unicode, malformed tokens, lossy out-of-range decimal/exponent forms and wrong known-field shapes reject visibly.

Objects and arrays are frozen, with null-prototype JSON objects. Unknown fields such as a literal `__proto__` remain own data and do not change prototypes. Import errors do not embed the document text.

## Binary references stay explicit

```js
const solution = parseOpenLifuExport('solution', solutionJsonText, {
  fileName: 'results/solution.v2.json',
});
console.log(solution.references);
// Native default companion: results/solution.nc;not opened or asserted to exist.

const volume = parseOpenLifuExport('volume', volumeMetadataText);
for (const ref of volume.references) {
  console.log(ref.field, ref.nativePath, ref.relativePath, ref.format);
}
```

References cover volume data, photoscan model/texture/material files, transducer geometry files and solution NetCDF data. `nativePath` is unedited. `relativePath` is only a conservative literal relative-POSIX hint; absolute names, traversal, Windows names, URI/encoded names and ambiguous segments retain their native value without that hint. It is not a filesystem/symlink containment check or permission grant. The host must explicitly choose and authorize any subsequent read.

When `simulation_result` is present, it stays the original base64 string. The reference says `embedded-base64`; bytes are not decoded or allocated automatically. Otherwise an explicitly supplied `fileName` permits a `conventional-companion` reference. The pinned source derives the companion from the filename **before its first dot**, not just its last extension. Without a filename or embedded value, no companion path is guessed. Native/model filenames are not rewritten.

NetCDF/HDF5, volume formats and mesh/texture/material payloads remain **unparsed binary boundaries**. This entry does not claim RF/IQ/image acquisition, scan reconstruction, simulation results decoding or treatment delivery. An application can select its desired binary reader/backend separately, only when needed.

## Common workflow and text logs

```js
import { createHealthApi } from 'health-codec/api';
import {
  openLifuExportDevice,
  iterateOpenLifuLog,
} from 'health-codec/files/openlifu';

const api = createHealthApi({ run: openLifuExportDevice('run') });
const device = await api.device('run').start({ text: selectedJsonText });
const events = await device.getEvents(); // Native Run metadata and exact raw document.
const original = device.api.connection().document;
await device.disconnect();

for (const line of iterateOpenLifuLog(selectedOperationalLogText)) {
  console.log(line.line, line.text, line.eol);
}
```

Every file handle offers `getProfile()` for native metadata. Run handles additionally offer `getEvents()` for the native run record; no event timestamps are invented. A stream is finite and yields once. Repeated getters can inspect the same selected document while connected. Disconnect releases the session's document reference; returned readings remain caller-owned. The handle's host receipt time is metadata-read time, not run/acquisition time. Setup accepts text only; it never accepts a filesystem/URL path or retargets parser limits/filename.

Operational logger formats vary. The lazy line iterator preserves CRLF/LF/CR, blank lines and unterminated final text without inferring time, severity, patient identity or treatment success. Joining `text + eol` reconstructs the original input. It keeps no line history; returning from iteration ends consumption. A JSON Run note remains unedited structured metadata, not an alternative log schema.

## Limits,workers and packaging

JSON defaults: 4 MiB UTF8 input, 200,000 key/value nodes and depth 32; configurable maxima are 64 MiB, 1,000,000 nodes and depth 128. Limits are validated before parsing. Native integer tokens are limited by the shared parser to 4096 characters. Text logs default to 4 MiB and 10,000 lines, with maxima of 64 MiB/1,000,000 lines. No unbounded file, reference or line queue is created. Text plus the bounded parsed tree remains available until the caller releases its result.

Imports are synchronous CPU work and run unchanged inside a browser module worker. No Python, NumPy, pandas, xarray, Slicer, k-Wave, GPU package, serial driver or Node backend is needed. The selected parser and common file bundle include only this integration and shared UTF8 helpers; the UART client and other device profiles are absent. The existing optional authenticated worker server can expose a host-selected file handle using the same request/response tools as other devices; exact bigint/nonfinite values survive its wire format. Runtime/file authenticity, backend selection and file access stay host-owned.

Remote transports keep their own payload/node limits; the existing wire format limits a bigint token to 256 characters, while the local metadata parser permits 4096. Exceeding a transport limit fails visibly rather than rounding. Larger documents/tokens can remain local or use an explicitly selected text/custom transport; the importer never silently truncates them.

Thirteen focused export tests, 256 isolated upstream Run serialization vectors, 19 field-set audits, strict public type hints, actual browser-worker, authenticated worker HTTP and offline core-only package checks cover this increment. Source checks execute only an isolated pure Run class with a standard JSON encoder substitute and inspect other classes' AST; they do not initialize the planning package. References and upstream source remain outside runtime dependencies. See [final evidence](OPENLIFU-AUDIT.md).
