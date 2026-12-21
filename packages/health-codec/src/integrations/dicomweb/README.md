# DICOMweb / PACS imaging and waveform bytes

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/DICOMWEB.md) · [API reference and types](#api-reference-and-types)

**Find imaging studies and retrieve metadata, images or frames.** Use an authorized imaging archive that offers DICOMweb and start with a selected test study.

**External resources** · [DICOM web services](https://dicom.nema.org/medical/dicom/current/output/chtml/part18/chapter_10.html) · [Orthanc plugin](https://orthanc.uclouvain.be/book/plugins/dicomweb.html)

<details>
<summary>Supported formats and testing limits</summary>

QIDO/WADO metadata, instances, frames and bulk bytes

Read-only protocol client and multipart/VR checks. PACS/site/vendor acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

**Find an imaging study**
1. Set the imaging server address, token provider and an authorized test patient ID. Run through `pacs.search.studies` first. Choose identifiers from the server results before requesting images.
2. Open the [code example](../../../docs/imaging/DICOMWEB.md#minimal-native-workflow) and supply those inputs.
3. Check the result. Study search results. The next call fetches metadata for a selected image.

## Setup

### Open the protocol session

Use the typed QIDO/WADO client for searches, metadata and byte streams; select explicit image/waveform projections rather than treating every PACS result as one sensor batch.

[Requirements and supported operations](../../../docs/imaging/DICOMWEB.md)

Entry points · `health-codec/clinical/dicomweb`

<!-- end overview -->

[Guide](../../../docs/imaging/DICOMWEB.md) · [route manifest](integration.json) · public import `health-codec/clinical/dicomweb`.

`model.ts` owns all 34 native JSON VR shapes, common tag hints, UID syntax and bounded envelope validation. `multipart.ts` owns independent binary MIME framing. `client.ts` owns the read-only QIDO/WADO method tree, requested-resource identity binding and privately issued bulk URI access. Shared HTTP ownership remains canonical in the clinical transfer module.

No STOW write, DIMSE connection, rendered/thumbnail substitute, pixel codec, waveform interpretation, vendor SDK or physical/live PACS acceptance is implied. The guide records complete shipped methods, I/O, limits, source references and focused synthetic/worker/loopback evidence.

<!-- generated driver guide -->

## DICOMweb imaging and waveform data

`health-codec/clinical/dicomweb` supplies a dependency-free, read-only QIDO-RS/WADO-RS client and reusable native DICOM JSON/multipart tools. The first implementation covers search, UID-scoped metadata, original DICOM instance representations, selected frame representations and explicitly authorized BulkDataURI reads. It runs in browsers, Node and workers; no PACS SDK, Java service or image renderer is required to retrieve native data.

## Minimal native workflow

```js
import {
  createDicomWebClient,
  dicomAttribute,
  dicomTags,
} from 'health-codec/clinical/dicomweb';

const pacs = createDicomWebClient({
  baseUrl: approvedDicomWebBase,
  getAccessToken,
});
const studies = await pacs.search.studies({
  match: { PatientID: selectedNativePatientId },
  include: ['StudyInstanceUID', 'StudyDescription'],
});
const path = { studyUid, seriesUid, instanceUid }; // explicitly selected native UIDs
const metadata = await pacs.metadata.instance(path);
const spacing = dicomAttribute(
  metadata.data[0],
  dicomTags.PixelSpacing,
  'DS',
);
for await (const part of pacs.retrieve.frames(path, [1, 3], { signal })) {
  await consumeEncodedFrames(
    part.body,
    part.contentType,
    part.transferSyntax,
  );
}
pacs.close();
```

The endpoint, native patient identifier, UIDs, token provider, `signal` and consumer are host application configuration. This code retrieves encoded/native bytes; `consumeEncodedFrames` is your decoder or storage hook. A part can contain several frames, particularly uncompressed multi-frame data: do not equate part number with requested frame number. Frame numbers are one-based, unique and strictly increasing. The client does not infer patient identity, orientation, calibration, timing, pixel layout or diagnosis from an endpoint or filename.

Use `try/finally` to close the owner when a session ends. Await host processing before advancing an iterator to provide backpressure. For large studies or sustained traffic, instantiate the client inside your server/device worker. Transfer an owned `part.body.buffer` once, rather than copying encoded images between threads. Client objects, token-provider functions and private reference records are not transferred or serialized as executable strings.

## Orthanc software preflight

Use the standalone Orthanc executable and DICOMweb plugin for your host. After building this package, run the following with the absolute paths to those two files.

```sh
node examples/dicomweb-orthanc-preflight.mjs "/path/to/Orthanc" "/path/to/DicomWebPlugin"
```

The example starts a temporary Orthanc instance, generates a one-frame MR image and two-frame ultrasound image, and uploads them to its isolated test archive. The client checks QIDO study and series search, UID-scoped metadata, Part 10 retrieval, and the exact bytes of a selected uncompressed frame for each modality. The example uses ephemeral local authentication and removes the test archive after shutdown. Windows x64 was verified with Orthanc 1.13.0 and its DICOMweb plugin 1.24. Scanner connectivity, clinical PACS permissions, and site-specific transfer syntax support remain separate acceptance checks. [Orthanc DICOMweb plugin](https://orthanc.uclouvain.be/book/plugins/dicomweb.html)

## Complete shipped method tree

| Method | Resource / behavior |
| --- | --- |
| `search.studies(query?,request?)` | `/studies` |
| `search.series({studyUid?}?,query?,request?)` | Global `/series` or `/studies/{study}/series` |
| `search.instances({studyUid?,seriesUid?}?,query?,request?)` | Global, study-wide or study/series-scoped instance search; series requires study |
| `metadata.study(studyUid,request?)` | Study metadata for its instances |
| `metadata.series(path,request?)` | Series metadata for its instances |
| `metadata.instance(path,request?)` | One UID-scoped instance's metadata |
| `retrieve.study(studyUid,options?)` | Native DICOM representations for the study |
| `retrieve.series(path,options?)` | Native DICOM representations for the series |
| `retrieve.instance(path,options?)` | Native DICOM instance representation |
| `retrieve.frames(path,frameNumbers,options?)` | Explicit frame representations; default `application/octet-stream` |
| `retrieve.bulkData(reference,{authorization,...options})` | Explicit retrieval of a same-client issued metadata reference |
| `close()` | Abort owned requests/readers, release HTTP credit and prevent new work |

Study, series and instance selectors use native UID strings, with numeric dot components, no leading-zero components and a 64-character bound. Syntax checking is not a UID registry or vendor capability check. No endpoint/AE-title discovery occurs. Global relational searches may be unsupported by a DIMSE proxy; the host must inspect its service conformance statement. A JSON metadata result is not a raw real-time acquisition feed.

### Search inputs and response completeness

`DicomSearchQuery` supports `match`, `include`, `limit`, `offset`, `fuzzyMatching`, `emptyValueMatching` and `multipleValueMatching`. Matching keys accept native keywords, hexadecimal tags and dotted sequence paths. Common keys such as PatientID, PatientName, StudyDate, AccessionNumber, Modality and StudyInstanceUID have hints; arbitrary native/private attributes remain expressible. Private creator requirements, matching semantics and supported attributes are the service's contract, not guessed by a dictionary.

Match values are strings preserving native wildcard, range, time-zone and UID-list syntax. Characters such as `&`, commas and non-ASCII names are encoded by the client. Do not pre-encode values. Include fields can be repeated natively or set to `all`; `all` does not guarantee that every attribute is returned by a server. Routing/limit/matching controls cannot be smuggled through the attribute filter object.

Search is **one page**, with default limit 100 and explicit offset. No entire-archive traversal, hidden next-page request or stable-order guarantee is added. Native Warning headers and partial statuses survive, including references to search status reports; those URLs are not followed. Current success responses use 200 and an array (possibly empty); the client also exposes earlier 204 empty queries and 206 partial responses. An empty 204 metadata response is rejected. A 200 result or an apparently full page is not proof of exhaustive archive coverage. Host paging/import logic must follow the site's conformance and consistency rules.

## Native JSON output and hints

`DicomJsonResult` contains `data`, `raw` (the **same complete dataset array**), original `rawText`, HTTP `status`, native `warning`, Fetch-exposed `responseHeaders`, and issued `bulkData` reference handles. JSON text remains exact, including numeric lexemes that JavaScript numbers cannot preserve. Returned objects are not rewritten, flattened, unit-converted or renamed. Private tags and unknown attribute members survive.

All **34 DICOM value representations** have discriminated expected shapes. `dicomAttribute(dataset, tag, vr)` adds VR-specific hints and rejects a mismatched VR instead of coercing it. `dicomTags` is a small convenience map of common tags, not a complete vendor or DICOM data dictionary.

| Native form | Type / preservation |
| --- | --- |
| `vr` | Exact AE/AS/AT/CS/DA/DS/DT/FL/FD/IS/LO/LT/OB/OD/OF/OL/OV/OW/PN/SH/SL/SQ/SS/ST/SV/TM/UC/UI/UL/UN/UR/US/UT/UV |
| String VR `Value` | Original strings, including DICOM date/time/UID syntax |
| DS / IS / SV / UV `Value` | Number **or string**, retaining native decimal/integer representation |
| FL / FD / SL / SS / UL / US `Value` | Native JSON numbers; raw text preserves original precision |
| PN `Value` | Person-name objects with Alphabetic, Ideographic and Phonetic component groups |
| SQ `Value` | Nested dataset arrays; empty sequence items stay `{}` |
| `null` array members | Explicit empty value members, distinct from an absent attribute |
| No Value/BulkDataURI/InlineBinary | Present empty attribute, retained as-is |
| Binary VR `InlineBinary` | Native base64 text, validated but never automatically decoded |
| Eligible VR `BulkDataURI` | Native URI string plus an issued reference; never auto-downloaded |

`parseDicomJson(text, options?)` validates the array/tag/VR/storage envelope, supported value shapes, base64 syntax, node/depth/dataset budgets and UTF-8 JSON expectations at the HTTP boundary. It does not assert every IOD, VM, group-length rule, numeric domain, character-length/repertoire rule, private dictionary, terminology, acquisition clock or clinical invariant. Attribute ordering and original text remain observable; there is no normalization into a new dataset. The source SpecificCharacterSet remains metadata; it does not replace UTF-8 for DICOM JSON.

Metadata reads require the native Study/Series/SOP Instance UID fields corresponding to the requested scope and reject missing or conflicting identifiers. The selector is captured before asynchronous work so changing a host object cannot retarget that check. This is resource binding, not patient matching or proof of the identity of a subsequently downloaded Part 10 object.

## Native instance/frame/bulk retrieval

Each `DicomRetrievedPart` contains owned exact `body` bytes, one-based `index`, lowercase MIME `headers`, original MIME `rawHeaderBytes`, native `responseStatus`, `warning`, original `contentType`, declared `transferSyntax`, native `contentLocation`, and Fetch-exposed `responseContentType`/`responseHeaders`. For a single-part response, headers come from Fetch and `rawHeaderBytes` is empty: original HTTP header octets are unavailable through Fetch. No Content-Location URI is followed.

Instance retrieval requests `application/dicom`; frame/bulk retrieval defaults to `application/octet-stream` and accepts an explicit native `mediaType` such as `image/jpeg`. The requested media and transfer-syntax combination must be supported by the service. This helper validates request syntax and returned media, not the entire transfer-syntax registry or compressed-pixel codec. Unknown native image/video subtype tokens remain requestable; unsupported server combinations fail explicitly. Rendered resources are a different operation and are not substituted when a native retrieval fails.

`transferSyntax` accepts a UID or request wildcard `*`. The returned property records the server’s declared transfer syntax, or `null` when omitted. The client reads declarations in the part header, outer header, and quoted multipart root media type used by Orthanc. Conflicting declarations, wildcard response syntax, and mismatches with a fixed requested syntax are rejected. Original content types remain available for host inspection. The client leaves the encoded bytes and their byte order unchanged.

Multipart and compatible single-part native responses are supported. Part Content-Length is checked when supplied; HTTP lengths are used for resource budgeting without confusing compressed HTTP length with decoded body size. Previously yielded parts remain yielded if a later part or terminator fails. Do not commit an entire study merely because its first part arrived or a partial response was iterable. No part-to-frame association, decoded pixel array, image rendering, orientation transform, waveform interpretation or clinical inference is synthesized.

### Explicit BulkDataURI access

```js
for (const reference of metadata.bulkData) {
  for await (const part of pacs.retrieve.bulkData(reference, {
    authorization: 'none', // host knows this is a signed/anonymous URL
    signal,
  })) {
    await storeNativeBulk(reference.path, reference.vr, part.body);
  }
}
```

References retain native `uri`, VR and a dataset/tag/sequence-item `path`. Absolute, root-relative and request-relative URIs resolve against the metadata/search request that supplied them. A source dataset mutation cannot change the separately held private download target. Copied, fabricated and other-client references fail before a request. The metadata itself remains usable when it mentions an external or unsupported URI; access checks occur only on explicit retrieval.

The host must choose `authorization:'none'` or `'bearer'` for every reference. `'none'` omits the bearer even on the same origin. By default, bearer reads stay under the configured service base and require its token provider. `allowedBulkDataBases` adds full host-approved download path prefixes; it does **not** grant token forwarding. `allowedBearerBulkDataBases` separately permits a prefix to receive the same approved service token, and download approval is still required. No whole-origin trust, signed-URL detection heuristic, credential fallback or automatic URI traversal is added.

HTTPS is required, with explicit numeric HTTP loopback support for local development. Bases reject query strings, credentials and fragments. Redirects and path separator/backslash escapes are rejected. Cookies, HTTP caching and referrers are disabled. Browser CORS and response-header exposure remain service configuration. An injected fetch implementation must honor this contract. Native headers, patient names, URLs and status reports may contain sensitive data even though exception messages contain no such content.

## Multipart and compute limits

`readDicomMultipart(asyncByteSource, contentType, options?)` is independently usable. It applies binary-safe KMP delimiter matching across arbitrary chunk splits, including false boundary prefixes inside bytes. One bounded reusable payload buffer grows geometrically; each completed part gets its own exact-sized owned body. The scan creates no per-byte pattern arrays. It yields one part at a time and closes its source on break/error.

The supported MIME subset uses CRLF delimiters, quoted or token boundary values, at most 70 boundary characters, bounded preamble/epilogue, and an explicit final boundary (with optional final CRLF). Duplicate/folded headers, non-ASCII header bytes, malformed quotes, nested MIME decoding, delimiter transport padding and encoded transfer bodies are not silently repaired. Content-Transfer-Encoding `binary`/`8bit` are permitted; base64 MIME bodies are rejected. Base64 **DICOM JSON InlineBinary** is a separate native storage form and remains supported as text.

| Bound | Default | Maximum / behavior |
| --- | --- | --- |
| Active HTTP operations | 4 | 32; no hidden queue; paused readers retain their slot |
| Token/header/metadata I/O deadline | 15s | Configurable 100 ms–120s; metadata body shares the deadline |
| Binary read inactivity deadline | 15s | Same setting, runs during network I/O rather than consumer processing pauses |
| DICOM JSON response bytes | 1 MiB | 64 MiB |
| Datasets per JSON response | 10000 | 100000 |
| JSON nodes / depth | 100000 / 32 | 1000000 / 64 |
| Query match keys / include fields | 128 / 256 | Fixed caps; encoded query at most 16 KiB |
| Requested frames | 4096 | Positive ascending int32 values; final request URL at most 16 KiB |
| Complete binary part | 64 MiB | 1 GiB |
| Total binary body bytes | 256 MiB | 1 TiB |
| Parts per response | 1024 | 100000 |
| MIME header block | 16 KiB | 64 KiB, at most 64 fields |
| Binary input chunk | 1 MiB | 16 MiB |
| Preamble / epilogue | 1024 bytes each | 64 KiB each |
| Consecutive empty chunks | 1024 | Fixed guard against no-data busy loops |
| Error status-report bytes | 16 KiB | Fixed; no unrestricted error-body buffering |

Binary bounds apply to received/decompressed bytes as well as declared lengths. One part is buffered before it is yielded; this is not constant-memory streaming within a single arbitrarily large instance. Configure the part budget for your workload and place parsing in a worker where appropriate. The standalone JSON parser also caps supplied text at 64 MiB characters; HTTP applies its byte budget first. Returned native objects/text and host-retained yielded parts add their own memory cost.

The shared clinical transfer owner is also used by [Bulk Data exports](../../../docs/clinical/BULK-DATA.md), so HTTP deadlines, token callback boundaries, concurrency credit, late-response cleanup and cancellation stay canonical. Imports/factories start no network, polling loop, worker or renewal timer. Breaking an iterator cancels its body; caller abort/client close also cancel a paused reader. There is no automatic retry, replay, hidden archive traversal, background prefetch task or file persistence. Native Fetch/stream buffering can still prefetch within their own transport implementation.

Errors expose stable `code`/HTTP status. `DicomWebError.report`, when supplied, retains bounded native report media/bytes and UTF-8 text where decodable. A Warning status-report URL is returned as native text, not automatically fetched or treated as another authorization grant. No patient/device control or chart write occurs.

## Validation and remaining scope

Focused tests cover every VR, raw native/null/sequence/private values, all two-way MIME wire splits, one-byte and large varied chunks, false boundary prefixes, MIME/JSON bounds, all search and metadata paths, UID binding, frame selection, transfer syntax/media checks, signed/external URI authorization, cancellation and actual synthetic HTTP/Node-worker execution. Strict public consumers check VR-specific PN/DS/SQ/binary hints and the full method tree with `skipLibCheck:false`. No real patient data, live PACS, vendor SDK, hospital credential or physical medical device was accessed.

This is a read-only protocol subset, not a complete DICOM conformance statement. STOW-RS store/update/delete, rendered/thumbnail resources, MPR/volume rendering, XML metadata, DIMSE/DICOM networking, Part 10 decoding, compressed pixel/video codecs, automatic paging/import checkpoints and per-vendor acceptance remain separate work. Access to waveform/pixel BulkDataURI bytes does not establish real-time EEG, ultrasound, optical/NIR acquisition or clinical calibration support.

Reviewed against DICOM PS3.18 **2026d**: [Studies service](https://dicom.nema.org/medical/dicom/current/output/chtml/part18/chapter_10.html), [QIDO search](https://dicom.nema.org/medical/dicom/current/output/chtml/part18/sect_10.6.html), [WADO retrieval](https://dicom.nema.org/medical/dicom/current/output/chtml/part18/sect_10.4.html), [JSON object structure](https://dicom.nema.org/medical/dicom/current/output/chtml/part18/sect_F.2.2.html), [VR mapping](https://dicom.nema.org/medical/dicom/current/output/chtml/part18/sect_F.2.3.html), [null values](https://dicom.nema.org/medical/dicom/current/output/chtml/part18/sect_F.2.5.html), [transfer syntax parameters](https://dicom.nema.org/medical/dicom/current/output/chtml/part18/sect_8.7.3.5.2.html), and [RFC 2046 MIME framing](https://www.rfc-editor.org/rfc/rfc2046.html#section-5.1.1). Implementations and representative artwork are original; no vendor runtime, dictionary or standards text is bundled. [Machine evidence](../../../evidence/coverage/dicomweb-coverage.json) and [the clinical inventory](../../../docs/clinical/CLINICAL.md) separate implementation from live site/model acceptance.

## Cleanup

Finish or cancel pending reads. Release any session, listener or transport your app opened. A standalone message parser has no connection to close.

<!-- generated API reference -->

## API reference and types

`health-codec/clinical/dicomweb` · [Type declarations](../../../dist/clinical/dicomweb.d.ts)

| Function | Pass in | What you get |
| --- | --- | --- |
| `createDicomWebClient` | Server and access settings | Use search.studies, metadata.instance or retrieve.frames. |
| `dicomAttribute` | Dataset, tag and expected value representation | The matching attribute. |

Paste this block into a TypeScript file. Hover over a name ending in `Args` to see the arguments in order. The next line names the result.

~~~ts
import type {
  createDicomWebClient,
  dicomAttribute,
} from 'health-codec/clinical/dicomweb';

type ClientArgs = Parameters<typeof createDicomWebClient>;
type Client = Awaited<ReturnType<typeof createDicomWebClient>>;

type AttributeArgs = Parameters<typeof dicomAttribute>;
type Attribute = Awaited<ReturnType<typeof dicomAttribute>>;

type Metadata = Awaited<ReturnType<Client['metadata']['instance']>>;
~~~

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
