# NIfTI MRI and multidimensional files

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/NIFTI.md) · [API reference and types](#api-reference-and-types)

**Inspect image dimensions and read part of an MRI volume.** Open a NIfTI file and choose how many image values to load. A Node reader can handle compressed files.

**External resources** · [NIfTI reference library](https://github.com/NIFTI-Imaging/nifti_clib)

<details>
<summary>Supported formats and testing limits</summary>

NIfTI1/2 files and optional positioned/gzip Node worker

All 16 native voxel types, metadata and finite reads. Actual producer/platform and clinical imaging acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read imaging once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Imaging · Recording or file · `niftiDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/imaging/NIFTI.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. `NiftiDeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. Include `count`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { niftiDevice } from 'health-codec/files/nifti';

export async function runSensor({ options, setup, request }) {
  const sensor = niftiDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getImaging(request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `imaging`. Look for `count`, `format`, `start`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging(request)` | `'imaging'` | `result.data.imaging` | `count`, `format`, `start`, `datatype`, `littleEndian` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('imaging', (data) => {
  console.log(data?.count, data?.format);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. Save large frames one at a time to limit memory. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('imaging')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 1) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('imaging', {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `niftiDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Guide](../../../docs/imaging/NIFTI.md) · [integration.json](integration.json) · [reader.ts](reader.ts) · [device.ts](device.ts)

`health-codec/files/nifti` owns dependency-free NIfTI-1/2 parsing, range reads, exact native data, explicit conversion/affine helpers and the common imaging handle. The matching optional Node integration owns filesystem/gzip worker access; no scanner or reconstruction backend is imported.

<!-- generated driver guide -->

## NIfTI MRI and multidimensional files

`health-codec/files/nifti` is an independent, dependency-free read-only NIfTI-1/2 reader. `health-codec-node/nifti` adds an owned file worker using Node built-ins. These are file formats, not scanner drivers: a dataset can contain anatomical images, fMRI, statistical maps, vectors, complex values or other producer-defined data. The intent and native metadata remain authoritative.

```js
import { createHealthApi } from 'health-codec/api';
import { niftiDevice } from 'health-codec-node/nifti';

const scan = createHealthApi({ scan: niftiDevice() }).device('scan');
await scan.setup({ path: '/host/authorized/scan.nii' });

try {
  const result = await scan.getImaging({ start: 0n, count: 4096 });
  if (result.status === 'ok') use(result.data.imaging); // Same native block as result.raw.
  for await (const result of scan.stream('imaging')) {
    if (result.status === 'ok') await consume(result.data.imaging);
  } // Finite, x-fastest linear blocks; no polling or background prefetch.
  const header = scan.api.connection().manifest.header;
} finally {
  await scan.disconnect();
}
```

Paths must be absolute and authorized by the host. Windows absolute paths work too. Paired files require both `path: '/host/scan.hdr'` and `imagePath: '/host/scan.img'`. The reader never searches sibling paths, follows an auxiliary filename, scans directories, fetches URLs or chooses files from patient metadata. The host must enforce path permissions, symlink policy and file immutability while open. Opening a local path does not establish patient identity or consent.

## Browser and direct file access

```js
import {
  openNifti,
  niftiBlobSource,
  niftiValues,
  niftiAffine,
} from 'health-codec/files/nifti';

const recording = await openNifti(niftiBlobSource(selectedFile)); // Browser File or Blob.
try {
  const block = await recording.readVoxels({ start: 0n, count: 128 });
  const native = niftiValues(block); // Explicit owned typed copy; no scaling.
  const affine = niftiAffine(recording.manifest.header, 'sform'); // Explicit choice; may throw.
} finally {
  await recording.close();
}
```

The core accepts any `NiftiSource = {size, read(offset,length,signal), close()}`. Sizes and file positions must be safe nonnegative JS integers. Reads must return the exact requested range and honor cancellation. `openNifti` owns its supplied source(s), closes them on initialization failure, and rejects reads after close. Source errors can retain the host's own detail; the Node worker exposes only fixed error codes. A custom source must arrange its own I/O deadlines and actually cancel pending I/O when closed. `niftiBlobSource` reads slices, releases its Blob reference on close and fences late replies; a running `Blob.arrayBuffer()` cannot itself be interrupted. Use your own Web Worker when CPU isolation is needed in a browser; no browser worker starts implicitly.

The same common factory is available in the core: `niftiDevice({open: (input, signal) => openNifti(niftiBlobSource(input.file), {signal})})`. Its setup input and output remain concrete TypeScript types. `getImaging` requires a `NiftiRead` range. `stream('imaging', {start?: bigint, count?: bigint})` defaults to the whole remaining file; `batchVoxels` defaults to 16384 and automatically shrinks to the byte ceiling. The stream reads only when advanced. A cancelled common operation closes its owned recording; native read/metadata access stays on `.api.connection()`. There is one canonical native property and no alias.

## Native shapes and interpretation

| Output | Preserved shape and meaning |
| --- | --- |
| `manifest.header` | Exact owned `raw` 348/540 bytes; version, storage, byte order, `datatype`, `bitpix`, `dim[8]`, active `shape`, exact bigint `voxelCount`, `dataBytes`, `dataOffset` |
| Header geometry | `pixdim[8]`, `qform {code,quaternion[3],offset[3],qfac}`, `sform {code,rows[3][4]}`; both transforms remain independent |
| Header acquisition/intent | `intent {code,parameters[3],name}`, `dimInfo`, `slice {start,end,code,duration}`, `timeOffset`, `units`, `calibration {min,max}`, `scaling {slope,intercept}`, description/auxiliary text |
| `manifest.headerBytes` | Exact header, extension flag, extension payloads and padding before data, or complete paired header file; owned bytes |
| `manifest.extensions[]` | Ordered `{code,size,raw}` entries; unknown/private codes and native payload padding retained; extension-specific byte order is not inferred |
| `readVoxels({start,count})` | `{format:'nifti', start:bigint, count:number, datatype, littleEndian, raw:Uint8Array}`; exact stored interleaved bytes with no calibration, scaling or byte-order rewrite |
| `niftiValues(block)` | Discriminated `{type, components, values}` typed copy; color and complex components remain interleaved, int64/uint64 remain BigInt arrays |

NIfTI uses x-fastest storage, then y, z, dimension 4 and remaining dimensions. `niftiVoxelIndex(header, bigintCoordinates)` computes an exact linear index with bounds checks. Dimensions 1–3 describe space; dimension 4 may represent time or frequency depending on unit/intent metadata. `units` stays a bitmask: low three bits are spatial units, bits 3–5 encode time/frequency units. No seconds, millimeters, sample rate or UTC timestamps are fabricated. For an actual time axis, native values are `timeOffset + m * pixdim[4]` in the declared unit; slice timing additionally depends on ordering and native start/end/duration. No slice reordering or timestamps are synthesized.

Fixed text fields stop at the first NUL and map bytes one-to-one to code points; they are not assumed UTF-8. Original text and unused header bytes remain in `raw`. Header numeric NaN/infinity values remain native, except where a required dimension/offset/size would be invalid. Helpers separately reject uninterpretable coefficients/geometry. Parsed fields do not change if you edit exposed raw bytes. Treat returned byte arrays as caller-owned data; they are not write-back views into the source file.

| Datatype codes | Native typed conversion |
| --- | --- |
| 2,256 | Uint8Array, Int8Array |
| 4,512 | Int16Array, Uint16Array |
| 8,768 | Int32Array, Uint32Array |
| 16, 64 | Float32Array, Float64Array |
| 32, 1792 | Complex64 Float32Array / Complex128 Float64Array; two components per voxel |
| 128, 2304 | RGB24 / RGBA32 Uint8Array; three/four components per voxel |
| 1024, 1280 | BigInt64Array / BigUint64Array, with no precision loss |
| 1536, 2048 | Float128 / Complex256 raw byte access; `niftiValues` throws `unsupported` because JS has no portable binary128 typed array |

Obsolete packed-binary code 1, unknown datatypes, inconsistent bitpix and Analyze 7.5 headers are rejected. Intent/transform/slice/unit numeric codes are preserved without requiring a closed enumeration. Typed copies swap component bytes only when necessary, preserving NaN payload bits and signed zero. Complex values are not replaced by magnitudes or phases.

`niftiScaledValues(block,header)` explicitly allocates Float64Array and applies `x*slope+intercept` to supported numeric components, including both complex components. Slope zero disables scaling and ignores the intercept. Non-finite active scaling coefficients throw `scaling`; no NaN-to-identity guess. Color, bigint and binary128 conversion throws `unsupported`, keeping native data available. Numeric Float64 scaling can still overflow or round; it is opt-in. RGB(A) is never numerically scaled by this helper.

`niftiAffine(header,'qform'|'sform')` returns a row-major 4×4 voxel-index-to-native-world matrix in declared native spatial units. It implements the quaternion/qfac convention and near-180° normalization; a non-positive transform code, non-finite geometry or non-positive qform spacing throws `geometry`. Unlike the reference convenience routine it does not replace invalid spacing with 1. It never chooses between transforms, flips to LPS, resamples, infers registration, changes voxel order or treats the two transforms as interchangeable. For unidentified transforms, use the retained native fields and a host policy.

## Bounds, compression and lifecycle

| Limit | Default / maximum |
| --- | --- |
| Raw block `maxReadBytes` | 8 MiB / 64 MiB |
| Header, extensions and padding `maxHeaderBytes` | 1 MiB / 16 MiB |
| Opaque extension entries `maxExtensions` | 256 / 4096 |
| Node source `maxFileBytes`, per source | 32 GiB / 1 TiB |
| Node gzip output `maxInflatedBytes`, per source | 128 MiB / 512 MiB |
| Node initialization/per-read `timeoutMs` | 30 s / 120 s |
| Pending read requests | One per recording; a second rejects `busy` |

Required dimensions, exact data product, source length and offset are checked before voxel allocation. File positions larger than `Number.MAX_SAFE_INTEGER` reject `bounds`, while a header-only parse retains exact bigint values. Single files require minimum offsets 352/544. Paired headers can be exactly 348/540 bytes without an extension flag. Extender flags and extension sizes are checked strictly; unknown codes are opaque, but malformed extensions fail rather than being silently ignored. If extensions are declared, entries must exactly fill the declared region; padding should be part of an extension's size. No arbitrary-length metadata JSON/XML or embedded DICOM is parsed or fetched.

The Node worker uses ordinary positioned file reads, not full-volume buffering or a native imaging backend. Owned raw blocks transfer to the caller. Generic source isolation entails an additional bounded byte copy; metadata is cloned once from the worker. No background read queue or whole-volume conversion exists. `readVoxels` permits a zero-length range at EOF. A read failure is returned to the caller; no implicit retry or reconnect occurs.

Gzip is explicit: `{compression:'gzip'}` for the header/single source and independently `{imageCompression:'gzip'}` for a paired image. Only then does the worker dynamically import built-in `node:zlib`. Gzip is sequential: the bounded decompressed source remains in worker memory for subsequent ranges. Peak decompression storage can approach twice the output ceiling per source while chunks are consolidated, plus bounded decoder/input buffers; a compressed pair can hold both outputs. Use plain files for large range-based workflows. Invalid/truncated gzip fails `compression`; output-limit overflow fails `bounds`. Neither suffix detection nor a new compression dependency is introduced. Browser callers must explicitly decompress within their own bounded source workflow; the core does not inflate gzip.

Abort/close/deadline terminates the owned Node worker, closes its descriptors and rejects pending work. Close is idempotent. Common wrappers return their normal source failure envelopes; direct APIs throw `NiftiError` codes: `input`, `header`, `datatype`, `bounds`, `extensions`, `unsupported`, `geometry`, `scaling`, `closed`, `busy`, `aborted`, `io`, `compression`, `timeout`. No OS path or native error payload is returned across the Node worker boundary.

## Evidence and remaining work

### Independent NiBabel preflight

From the workspace root, run `node packages/health-codec-node/examples/nifti-nibabel-preflight.mjs <python-executable>` with a Python environment that already has NiBabel 5.3.2 and NumPy 2.2.6. NiBabel writes a gzip NIfTI-1 volume and a big-endian NIfTI-2 header/image pair. The Node file worker reads both through the public imaging handle. The check compares all 48 synthetic voxels, exact stored bytes, scaled values, x-fastest ordering, and independently coded qform and sform matrices. It deletes the generated files after the run. Python is needed only for this optional preflight.

The implementation follows the [official NIfTI reference headers](https://github.com/NIFTI-Imaging/nifti_clib), pinned in [the inventory](../../../evidence/coverage/nifti-coverage.json). Independent Python `struct` fixtures cover all 64 version/endian/datatype combinations. Focused tests cover native pairs/offsets, exact big integers, metadata, transforms, scaling, malformed/truncated headers/extensions/images, cancellation/busy/timeout/cleanup, real file workers, explicit gzip and a 256 MiB sparse-volume tail read. Strict public consumers verify setup, raw output, native tools, stream and typed-array narrowing.

No real patient/scanner file or physical platform has been accepted. [BIDS sidecar inheritance/provenance and nearest simple .bval/.bvec selection](../../../docs/files/BIDS.md) are separately implemented. Full BIDS dataset validation, diffusion gradient interpretation and ASL semantics, CIFTI semantic parsing, image rendering/resampling/registration, compressed pixel backends, writing and MRD k-space/reconstruction remain separate work. Files with e.g. CIFTI extension payloads can retain those bytes, but this does not establish CIFTI support. [Imaging roadmap](../../../docs/imaging/IMAGING.md) distinguishes reconstructed files, raw acquisitions and ultrasound RF/IQ research routes. Run the optional add-on's `examples/nifti-read.mjs` against a host-authorized file for a finite worker example.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Imaging · Recording or file · Core · niftiDevice

`health-codec/files/nifti` · [Type declarations](../../../dist/files/nifti.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `niftiDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging(request)` | `result.data.imaging` |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof niftiDevice>;
type Settings = Parameters<Definition['setup']>[0];
type Driver = ReturnType<typeof niftiDevice>;

type SensorInputs = {
  options: Parameters<typeof niftiDevice>[0];
  setup: Settings;
  request: Parameters<Driver['getImaging']>[0];
};
~~~

The typed function starts with `export async function runSensor({ options, setup, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof niftiDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
