# ISMRMRD HDF5 containers

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Setup and common workflow](#setup-and-common-workflow)
- [Native file API](#native-file-api)
- [Logical response versus file-storage bytes](#logical-response-versus-file-storage-bytes)
- [Allocation control and process ownership](#allocation-control-and-process-ownership)
- [Common selection, evidence and remaining work](#common-selection-evidence-and-remaining-work)

</details>
<!-- end guide navigation -->

This route reads established ISMRMRD HDF5 containers independently of an `ismrmrd` SDK. The optional `health-codec-node/ismrmrd/hdf5` entry owns a Python/HDF5 child process; `health-codec/files/ismrmrd-hdf5` supplies dependency-free expected types, response decoding, typed value/text helpers and the common device factory. It does not load HDF5 in a browser or on import.

The existing [established binary protocol](ISMRMRD.md), HDF5 containers and newer Yardl MRD are distinct formats. This reader opens a host-authorized local HDF5 file and explicitly selects its acquisition group. It does not interpret a `.mrd` suffix as proof of a particular format.

## Setup and common workflow

The selected interpreter needs h5py and NumPy; h5py's normal installation supplies its NumPy dependency. Tested: Python 3.11.0, h5py3.15.1, HDF5 1.14.6 on this Windows host. `ismrmrdHdf5Requirements` exposes this requirement without starting a process. Its informational setup command is `<your Python> -m pip install h5py==3.15.1`. No runtime invokes that command, downloads an interpreter or installs a peer. Existing h5py on this host was used for validation.

```js
import { createHealthApi } from 'health-codec/api';
import { ismrmrdHdf5Device } from 'health-codec-node/ismrmrd/hdf5';

const scan = createHealthApi({ scan: ismrmrdHdf5Device() }).device('scan');
await scan.setup({ path: '/host/authorized/scan.mrd', group: '/dataset' });

try {
  const readout = await scan.getImaging({ kind: 'acquisition', index: 0 });
  if (readout.status === 'ok') await consume(readout.data.imaging);
  for await (const result of scan.stream('imaging', { kind: 'waveform' })) {
    if (result.status === 'ok') await consumeWaveform(result.data.imaging);
  }
  const native = scan.api.connection();
  const experimentXml = await native.readText('/dataset/xml');
} finally {
  await scan.disconnect();
}
```

Windows absolute paths are supported too. `pythonPath` selects an existing interpreter; the default command is `python` on Windows and `python3` elsewhere. It is spawned directly with `shell:false`, isolated Python mode and an owned bridge script. A missing interpreter/import reports `backend-missing`; incompatible native ABI/discovery reports `backend`. The host must authorize both executable and data paths. No API key, account login, scanner connection or reconstruction entitlement is implied.

`group` can be omitted only when exactly one root hard-linked group exists. Multiple root groups return `ambiguous-group` rather than silently selecting a study. Explicit group paths must be absolute HDF5 object paths and traverse hard links only. The manifest includes the bounded root group list so the host can offer its own selection UI. Paths are never followed out to external HDF5/raw files. The host remains responsible for local filesystem/symlink permissions and keeping the source unchanged while open.

## Native file API

```js
import { openIsmrmrdHdf5File } from 'health-codec-node/ismrmrd/hdf5';
import {
  ismrmrdHdf5Values,
  ismrmrdHdf5Trajectory,
  ismrmrdHdf5Text,
} from 'health-codec/files/ismrmrd-hdf5';

const file = await openIsmrmrdHdf5File({
  path: '/host/scan.mrd',
  group: '/dataset',
});

try {
  const acq = await file.readAcquisition(0);
  const samples = ismrmrdHdf5Values(acq); // complex64,interleaved Float32Array.
  const trajectory = ismrmrdHdf5Trajectory(acq);
  const xml = ismrmrdHdf5Text(await file.readText('/dataset/xml'));
  const images = file.manifest.images;
  const image = await file.readImage(images[0].path, 0); // Exact image series selection.
} finally {
  await file.close();
}
```

| Method / manifest entry | Expected data |
| --- | --- |
| `manifest.acquisitions`, `readAcquisition(index)` | `/group/data` compound records: typed native 340-byte header, trajectory float32 and complexfloat32 readout bytes |
| `manifest.waveforms`, `readWaveform(index)` | `/group/waveforms` compound records: typed native 40-byte header and uint32 sample bytes |
| `manifest.images[]`, `readImage(seriesPath,index)` | Exact image group with `header`, `attributes`, `data`; all 8 native scalar/complex datatypes, header fields, original attribute text bytes and native dimensions |
| `manifest.arrays[]`, `readArray(datasetPath,index)` | Additional supported numeric/complex datasets, selected by exact cataloged path; one leading record index removed, remaining dimensions retain file order |
| `manifest.texts[]`, `readText(datasetPath)` | Cataloged `xml`, `config`, `config_file` datasets; byte-preserving text response with declared ASCII/UTF8 encoding; no file/config execution |
| `manifest.unknown[]` | Other bounded child objects reported by path/kind; unknown nested groups are not recursively interpreted or automatically read |
| `stats()` | Tracked native VLEN allocation high-water mark and refused allocation count; no sample read, patient metadata or process-memory claim |

`readAcquisitionHeader(index)`, `readWaveformHeader(index)` and `readImageHeader(seriesPath,index)` project only fixed named fields and return typed `{kind:'acquisition-header'|'waveform-header'|'image-header',header,headerBytes,...}` responses. They never load sample/attribute VLEN payloads, so a host can inspect compression flags and metadata even when that payload profile is unsupported. These native methods are available on `.api.connection()`; full record selection stays explicit in the common getter.

Setup catalogs shape, type, counts and selected known fields without reading sample or XML payloads. Missing acquisition/waveform datasets are `null`, not empty fabricated recordings. Image entries are `{path,count,shape:[channels,z,y,x],dataType,encoding}`. Array entries preserve their own dimensions without assuming they describe an image. Text entries include their role/path/encoding. The backend descriptor reports actual interpreter/h5py/HDF5 versions and `dynamicPlugins:false`.

The accepted established profile uses rank1 acquisition/waveform compound datasets; image header/attribute arrays with the same leading record count; and image data of shape `[records,channels,z,y,x]`. Header dimensions, data_type, attribute byte length and stored image shape must agree for the selected record. All acquisition/image/waveform named fields are typed as documented in [the binary/native header guide](ISMRMRD.md); exact uint64 flags and channel masks remain bigint. Native ticks, sample intervals, directions, discard/center indices, noise/calibration flags and custom waveform IDs are not normalized or interpreted clinically.

Compound members are matched by name/type rather than assuming file offsets equal a C struct. Both byte orders are supported; native header padding is not logical HDF5 data. Canonical waveform response padding is zero, while its named fields remain unchanged. Missing/extra header members, incompatible signedness/width/subarray dimensions and mismatched payload lengths fail `schema`. The reader does not silently drop extra compound fields. Compression-flagged raw acquisition profiles remain `unsupported` rather than being mislabeled ordinary floats. Image files with complex pairs named `real`/`imag` or `r`/`i` use native field conversion; unsupported datatype families fail explicitly.

## Logical response versus file-storage bytes

Every record is a discriminated `IsmrmrdHdf5Record` with `{format:'ismrmrd-hdf5',kind,path,index,littleEndian:true,raw,native}`. **`raw` is the exact decoded bridge payload in canonical little endian. It is not compressed HDF5 storage bytes or an unchanged binary-protocol capture.** HDF5 performs its normal named-member/endian conversion. No byte-order, compression or unused-memory-padding provenance is invented. Header field values, native sample ordering and unscaled data remain available.

| Record kind | Concrete fields / buffer order |
| --- | --- |
| `acquisition` | `header`, `headerBytes`, `trajectory`, `data`; raw payload is 340-byte canonical header, trajectory float32 bytes, complexfloat32 data bytes |
| `waveform` | `header`, `headerBytes`, `data`; raw payload is 40-byte canonical header then uint32 data bytes |
| `image` | `header`, `headerBytes`, `attributes`, `data`, `shape`; raw payload is 198-byte canonical header, attribute bytes, logical image bytes |
| `array` | `dataType`, `shape`, `data`; raw payload is the logical numeric/complex bytes |
| `text` | `encoding`, `data`; raw payload is logical string bytes, not a file path to open or an XML command |

All byte views share one owned response buffer. `native` retains the typed bridge description with exact path, index, part lengths and applicable datatype/shape/encoding. `decodeIsmrmrdHdf5Record(native,bytes)` validates a backend response and copies it by default; `{takeOwnership:true}` is only for a uniquely owned buffer the caller relinquishes. It is not an HDF5 parser. A host can inject its own compatible backend through the core common factory without installing the Node add-on.

`ismrmrdHdf5Values(record)` explicitly allocates a typed copy: uint16/int16/uint32/int32/float32/float64/complex64/complex128, with precise discriminated `values` and `components` hints. Complex components remain interleaved and are not replaced by magnitudes. `ismrmrdHdf5Trajectory(acq)` explicitly copies float32 coordinates. Typed conversion is optional; raw bytes remain accessible for host workers or other pipelines.

Acquisition order is real/imaginary component fastest, then sample, then active coil. Trajectory order is coordinate fastest, then sample. Waveforms are sample fastest, then channel. Image arrays retain stored `[channels,z,y,x]` dimensions with x fastest. Other arrays keep the file's remaining row dimensions; scalar records are allowed. No coil remapping, discard removal, geometry registration, time association, unit calibration, FFT/reconstruction or image resampling is applied.

`ismrmrdHdf5Text(record)` strictly decodes declared ASCII/UTF8 only when requested. Invalid bytes fail `text`; the bytes remain available. VLEN strings exclude HDF5's storage terminator. Fixed-width strings preserve their entire declared padding; `{stripFinalNuls:true}` explicitly trims final NUL bytes. Fixed image-attribute strings must agree with the header's declared byte length; padded values whose length disagrees are rejected rather than silently rewritten. XML, MetaAttributes, config text and config filenames remain data. The separately imported [typed XML profile](ISMRMRD-XML.md) accepts experiment `record.data` and image `record.attributes`, without changing the container reader or its backend requirements. Matching experiments to records remains explicit; arbitrary XSD validation is not promised.

## Allocation control and process ownership

The audited h5wasm0.10.3 dataset read calls H5Dread with its default transfer properties; it does not expose the per-request custom VLEN allocation manager needed by this route. A post-read JS size check cannot prevent those earlier native allocations. This implementation therefore uses the official [H5Pset_vlen_mem_manager](https://support.hdfgroup.org/documentation/hdf5/latest/group___d_x_p_l.html) interface inside the isolated optional process.

For an acquisition/waveform, the bridge first projects only its fixed header without loading VLEN payloads. It checks declared byte counts, then reads exactly one record with bounded custom allocation/free callbacks. Actual VLEN lengths must match the declared sample/trajectory counts too. A field longer than its header suggests cannot allocate beyond the selected payload budget; refused allocations return `bounds`. Tracked allocations are released after success or partial native failure, and subsequent valid reads can continue. Metadata strings use a separate bounded allocator. Regular image/array buffers and decoded HDF5 chunks are checked before allocation/read.

| Limit | Default / maximum |
| --- | --- |
| Logical data/VLEN `maxReadBytes` | 8 MiB /64 MiB per record |
| Text/attributes `maxMetadataBytes` | 1 MiB /16 MiB; VLEN terminator permits one extra byte |
| Uncompressed HDF5 `maxChunkBytes` | 16 MiB /64 MiB |
| Object enumeration `maxEntries` | 256 /4096 names across the bounded catalog walk |
| Numeric array rank `maxDimensions` | 16 /32 |
| Source `maxFileBytes` | 32 GiB /1TiB |
| Startup/default request `timeoutMs` | 30s /120s |
| Optional request override `readTimeoutMs` | Defaults timeoutMs /120s |
| Response description / outstanding requests | 1 MiB /one |

Limits apply separately. For example, a record can contain a bounded data payload, attribute text, small canonical header and simultaneous native/IPC copies. The native callback budget does not cap all Python/NumPy/HDF5 metadata/process memory. HDF5 chunk cache is explicitly bounded; total native parser memory is not a hardened sandbox guarantee. File permissions and trusted local-file policy remain host responsibilities. The process boundary, deadlines and payload limits are explicit controls, not clinical or general untrusted-file certification.

No request queue, prefetch, whole-volume scan, sample-to-JSON conversion, base64 payload encoding or per-sample Python loop is used. Native HDF5 fills contiguous typed buffers; IPC carries one bounded JSON description plus binary bytes. Node coalesces the received body once and passes its owned buffer into the typed response decoder. Opened files stay in one owned process rather than reopening/reimporting a backend for each call. Numerical thread pools are limited to one because this route performs I/O/type conversion, not parallel reconstruction. Host apps can put their controller in an existing worker when they need to isolate even the bounded parent-side byte copies.

Only known built-in HDF5 filter IDs are accepted: deflate, shuffle, Fletcher32, SZIP and scale-offset; availability still depends on that installed HDF5 build. [Dynamic plugins](https://support.hdfgroup.org/documentation/hdf5/latest/group___h5_p_l.html) are disabled in this child through both environment and HDF5 loading state. Soft/external links, external raw storage and virtual datasets are rejected. The bridge does not load a filter plugin, remote file driver, external config or vendor DLL from a file's metadata. Native ABI discovery accepts one HDF5 library bundled with the selected h5py installation, checks a valid dataset handle, and fails instead of guessing a library from PATH. System-linked/non-vendored h5py builds and Linux/macOS discovery remain unaccepted platform routes.

Close/abort/startup timeout/active request timeout kills the owned process, releases its file handles and rejects pending work. Response delivery checks elapsed time too, so heavy pipe activity cannot cancel an already-expired deadline before its timer callback runs. Consumer pauses consume no deadline and cause no sample reads. Close is idempotent. Schema/bounds/native-profile errors for one record are reported without automatically destroying a still-usable process; transport/framing/deadline failures close it. Fixed error codes keep OS paths/native stderr out of responses: `input`, `schema`, `bounds`, `ambiguous-group`, `version`, `unsupported`, `busy`, `closed`, `aborted`, `io`, `timeout`, `backend`, `backend-missing`, `text`.

## Common selection, evidence and remaining work

`getImaging` accepts an explicit family request: `{kind:'acquisition'|'waveform',index}`, `{kind:'image'|'array',path,index}` or `{kind:'text',path}`. Finite streams accept acquisition/waveform family or exact image/array path, plus optional `start` and `count`; omission reads that dataset to EOF under consumer demand. No cross-dataset order/timestamp merge is invented. The native `.api.connection()` offers each concrete method and the catalog. Breaking a common stream preserves the file for more reads; disconnect closes it. Aborting a common operation closes its owned process.

When registering this source with the shared HTTP/socket server, its authorization, RPC/frame bounds and operation deadlines still apply. Configure those host limits together with the file's record/metadata budgets; native data access remains available through the local connection.

Independent h5py fixture generation covers both byte orders, all 8 image datatypes, compound/VLEN raw acquisition and waveform datasets, compressed images, UTF8/fixed metadata, additional arrays and malformed/oversized cases. The tests exercise actual native allocator refusal/high-water marks, recovery, partial failures, links/storage rejection, group selection, process cleanup, cancellation, deadlines, typed common methods and strict public consumers. [Machine coverage](../../evidence/coverage/ismrmrd-hdf5-coverage.json) pins the reference source and records final checks. A finite `health-codec-node/examples/ismrmrd-hdf5-read.mjs` example ships with the optional add-on.

No actual scanner/vendor-produced container, patient data or hospital endpoint has been accepted. [Newer MRD Yardl binary/NDJSON](MRD.md) is implemented separately. Additional nonstandard HDF5 dataset profiles, live SWMR updates, writing, reconstruction and browser-native bounded HDF5 remain separate routes. [Imaging roadmap](IMAGING.md) tracks these alongside BIDS, ultrasound RF/IQ and medical gateways. No scanner-control workflow or clinical interpretation is introduced.
