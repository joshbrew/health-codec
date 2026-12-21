# Typed ISMRMRD experiment and image XML

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Expected output and preservation](#expected-output-and-preservation)
- [Experiment profile and types](#experiment-profile-and-types)
- [Image MetaAttributes](#image-metaattributes)
- [Bounds, deployment and evidence](#bounds-deployment-and-evidence)

</details>
<!-- end guide navigation -->

`health-codec/clinical/ismrmrd/xml` is an independent, browser-compatible UTF-8 metadata module with no runtime dependencies. It composes with the existing [binary stream](ISMRMRD.md) and [HDF5 container](ISMRMRD-HDF5.md) readers. XML parsing is explicit: opening a recording does not parse, reinterpret or attach experiment metadata to every sample.

```js
import {
  parseIsmrmrdExperimentXml,
  parseIsmrmrdImageMeta,
  ismrmrdExperimentEncoding,
  ismrmrdMetaAttribute,
} from 'health-codec/clinical/ismrmrd/xml';

// An explicitly selected HDF5 recording, opened by your existing device workflow.
const header = await parseIsmrmrdExperimentXml(
  (await recording.readText('/dataset/xml')).data,
);
const acquisition = await recording.readAcquisition(0);
const encoding = ismrmrdExperimentEncoding(
  header,
  acquisition.header.encoding_space_ref,
);
const image = await recording.readImage('/dataset/image_1', 0);
const meta = await parseIsmrmrdImageMeta(image.attributes);
const echoTimeMs = ismrmrdMetaAttribute(meta, 'EchoTime'); // number | undefined
```

The same parsers accept `message.textBytes` for an established binary `header` message, or `message.attributes` for an image message. A host can use its normal `getImaging()` / `stream('imaging')` workflow and access those native fields. No new authentication, transport or device lifecycle is introduced. Keep experiment association explicit: `encoding_space_ref` is a zero-based index within the matching header, not a globally unique source identifier. `ismrmrdExperimentEncoding` checks an exact nonnegative safe integer and bounds; it cannot prove that two records belong to the same scan. No waveform-ID-to-description association is guessed.

## Expected output and preservation

Both asynchronous parsers return `{profile, data, raw, rawXml, tree, extensions}`:

| Field | Meaning |
| --- | --- |
| `data` | `IsmrmrdExperimentHeader`, or ordered `readonly IsmrmrdMetaEntry[]` |
| `raw` | Owned exact UTF-8 input bytes, including BOM, whitespace and terminators |
| `rawXml` | Exact decoded input text, before optional trailing-NUL removal |
| `tree` | Namespace-aware tree retaining child order, qualified attributes and parsed text |
| `extensions` | Explicitly preserved unknown element subtrees plus structural paths; empty with the default strict element policy |
| `profile` | `ismrmrd-xsd-98dfbbf` or `ismrmrd-meta`; identifies this parser profile |

String inputs are encoded after checking byte length and Unicode well-formedness. Byte inputs, including Buffer subviews, are snapshotted before asynchronous parsing. SharedArrayBuffer input is rejected. UTF-8 errors reject; other encodings are unsupported. Tree text follows XML entity/line-ending processing; comments, processing instructions, declarations and lexical spellings remain in `rawXml`, not tree content. Tree element/attribute names use the shared parser's documented ASCII-name profile; Unicode text/attribute values are supported.

Do not log raw headers, extension paths or parsed participant fields automatically. Errors contain only fixed `IsmrmrdXmlError.code` values: `input`, `bounds`, `xml`, `schema`, `value`, `aborted`. No source text, names, paths or native diagnostic strings are embedded.

## Experiment profile and types

All **36 named types** and inline scalar restrictions in the pinned [official XSD](https://github.com/ismrmrd/ismrmrd/blob/98dfbbf43e6d8d9d689effc54a451690e1d832b9/schema/ismrmrd.xsd) have generated TypeScript shapes and inert runtime descriptors. The root namespace must resolve to `http://www.ismrm.org/ISMRMRD`; namespace prefixes can vary. Coverage includes subject/study/measurement information, system/coils, experimental conditions, multiple encoding spaces/limits/trajectories, parallel imaging/multiband, diffusion/sequence parameters, all four user-parameter families, referenced SOP IDs and waveform descriptions.

The profile checks required fields, multiplicity, sequence order versus unordered `all` groups, known enums, the pinned gender pattern, scalar lexemes and integer ranges. Required `encoding` and experimental conditions are enforced. Repeating fields always appear as arrays, including empty arrays for optional repeats. Optional singleton fields stay absent. An XSD element default applies only to a present empty element; it does not invent an absent required element.

| Native XSD type | JavaScript representation |
| --- | --- |
| `long`, `unsignedLong` | Exact signed/unsigned 64 `bigint`; overflow rejects |
| `unsignedShort`, `unsignedInt` | Bounded integer `number` |
| `float` | Float32-rounded `number`, including signed zero, INF, -INF and NaN |
| `double` | Binary64 `number`, including XSD non-finite spellings |
| `date`, `time` | Whitespace-collapsed lexical `string`, retaining timezone; calendar/range checks, no Date conversion or inferred zone |
| `base64Binary` | Validated original text including whitespace; no implicit decoding |
| `string` / enums | XML-processed text, without arbitrary trimming |

The schema's patientGender pattern is retained as a pattern, not silently rewritten into a stricter enum. Numeric parsing never accepts hex, locale commas or JavaScript's `Infinity` spelling. Calendar handling follows the documented XSD1.0 lexical rules, including no year zero, extended years, optional zone and end-of-day `24:00:00` with zero fractional seconds. The optional .NET oracle uses a canonical positive-year/00:00 fixture because its calendar implementation rejects some W3C-permitted lexical variants. Original lexemes remain available in `rawXml` even when whitespace collapses or float32 rounds.

This is a **pinned structure/scalar profile**, not a general W3C XSD validator. It does not retrieve or execute arbitrary schemas, infer physical/clinical validity, compare minimum/maximum/center semantics, reconcile dimensions with sample payloads, prove UIDs or apply DICOM registration. Attributes are retained without general XSD attribute validation. Dynamic `xsi:type` and `xsi:nil` are rejected; schema-location attributes are inert and never fetched. The shared parser is intentionally not a full XML/XSD implementation.

`unknownElements` defaults to `'reject'`. Set `{unknownElements:'preserve'}` to retain vendor/future element subtrees in `extensions` and `tree`; they do not enter the typed projection or satisfy required known fields. A foreign-namespace `trajectory` cannot impersonate the required native field. Every raw input is retained regardless of extension policy.

## Image MetaAttributes

The official [MetaContainer description](https://ismrmrd.readthedocs.io/en/stable/mrd_image_data.html#metaattributes) and pinned [reference serializer](https://github.com/ismrmrd/ismrmrd/blob/98dfbbf43e6d8d9d689effc54a451690e1d832b9/libsrc/meta.cpp) define a no-namespace `ismrmrdMeta` root, `meta` children, one `name` followed by one or more `value` elements. Empty containers, names and values are retained. Custom names are normal metadata, not unknown structural elements.

```js
import { ismrmrdMetaValues } from 'health-codec/clinical/ismrmrd/xml';

const nativeValues = ismrmrdMetaValues(meta, 'vendor-specific-name');
const row = ismrmrdMetaAttribute(meta, 'ImageRowDir'); // readonly [number,number,number] | undefined
const center = ismrmrdMetaAttribute(meta, 'WindowCenter'); // bigint | undefined
```

The ordered entry array retains duplicate names and value order. `ismrmrdMetaValues` aggregates matching names in order, following the reference append behavior without its map/sort roundtrip. `ismrmrdMetaAttribute` performs an explicitly requested projection:

| Name | Result / checks |
| --- | --- |
| DataRole, SeriesDescription, SeriesDescriptionAdditional, ImageComments, ImageType | String arrays, including values from duplicate entries |
| ImageRowDir, ImageColumnDir, ImageSliceDir | Exactly 3 double values; no normalization or rotation |
| RescaleIntercept, RescaleSlope, EchoTime, InversionTime | One double; echo/inversion times documented in milliseconds |
| WindowCenter, WindowWidth | One signed 64 bigint projection; native C `long` width varies, so raw text remains authoritative |
| LUTFileName | One inert string; no file lookup |
| ROI, `ROI_*` | Double array of 6 display fields followed by row/column pairs; no inferred physical coordinates, polygon closure or rendering |

An absent attribute returns `undefined`. Bad cardinality, invalid numbers and duplicate singleton attributes fail `value`, leaving native entries unchanged. Use `ismrmrdMetaValues` for arbitrary custom formats. Parsing the container does not require standard numeric values to be valid: an invalid known value remains readable as native text until a typed projection is requested.

No rescale/window/ROI/LUT operation is applied. Image axis metadata can differ from acquisition read/phase/slice axes after reconstruction. Current image documentation lists RGB `image_type=6`, while the pinned older C header enum ends at 5; native numeric image_type is retained without inventing RGB conversion or altering header geometry.

## Bounds, deployment and evidence

| Option / resource | Default / ceiling |
| --- | --- |
| `maxBytes` | 1 MiB /16 MiB, checked before input copy/encoding |
| `maxNodes` | 10,000 /100,000, including preserved extensions |
| `maxDepth` | 32 /64 |
| Attributes per element | 256 |
| Token characters | Input byte budget, minimum 64 internally |
| XML event count | `maxNodes * 8 + 256` |
| Automatic I/O, backend installs, prefetch | None |

DTD/internal/external entities and schema execution are disabled. Predefined XML/numeric character references remain supported. Trailing NUL bytes reject by default; `{stripFinalNuls:true}` only removes a final run for parsing and retains original `raw`/`rawXml`. AbortSignal is checked during asynchronous parsing. Projection is synchronous after the bounded tree exists; for an interactive application's larger metadata workloads, invoke the module in that application's existing worker. The module does not launch one worker per small XML record or load a native backend.

Memory is bounded by input bytes plus tree/node/attribute limits, not a universal process RSS cap. The parser holds raw bytes, decoded text and a bounded tree; projection adds objects/arrays and scalar values. It is a complete small metadata read, not a whole-acquisition or whole-HDF5 read. Parse a shared experiment once and reuse it. Bigint conversion is limited to at most 20 significant digits; large calendar years use the last four digits for the Gregorian leap cycle.

The repository's `scripts/generate-ismrmrd-xml.py` regenerates shapes/descriptors using Python stdlib only; `--check` detects drift without writing. Python is a development generator, not a JS runtime dependency. The original schema/license are included in `src/integrations/ismrmrd/schema/`; schema digest, source pins, implementation digests, strict consumer fixtures and focused validation are recorded in [ismrmrd-xml-coverage.json](../../evidence/coverage/ismrmrd-xml-coverage.json). The synthetic full header has an independent existing .NET XSD validation script; actual native HDF5-to-XML handoff is tested through the isolated backend.

[Newer MRD Yardl binary/NDJSON](MRD.md) is now implemented as a separate route. Producer-exported files, physical scanners and clinical interpretations remain unvalidated; no patient data was used.
