# BIDS dataset metadata and provenance

<!-- generated overview -->

[All drivers](../README.md) / [Streams and recordings](../README.md#streams-and-recordings) · [Detailed guide](../../../docs/files/BIDS.md) · [API reference and types](#api-reference-and-types)

**Find research recordings and read their descriptive files.** Point the reader at a BIDS dataset and select a file and its accompanying metadata.

**External resources** · [BIDS specification](https://github.com/bids-standard/bids-specification/tree/fbe1af9aa1fa1bb32811d0e5f4be4bee3130bc3b)

<details>
<summary>Supported formats and testing limits</summary>

Explicit BIDS inventory, metadata and sidecars

Bounded typed metadata reader. Full dataset-validator and actual producer acceptance remain.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read imaging once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Imaging · Recording or file · `bidsDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/files/BIDS.md).

| Pass in | Where it comes from |
| --- | --- |
| `files` | Functions that open the files you have. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. Include `path`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ files, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bidsDevice } from 'health-codec/files/bids';

export async function runSensor({ files, request }) {
  const sensor = bidsDevice();
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', files);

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

**What you should see** · The console shows the reading under `imaging`. Look for `data`, `dataset`, `sidecars`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging(request)` | `'imaging'` | `result.data.imaging` | `data`, `dataset`, `sidecars`, `origins`, `path` |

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

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button. Pass the `imaging` stream options as `streamRequest`.

~~~js
let count = 0;
const live = device.subscribe(
  'imaging',
  (data) => {
    console.log(data?.data, data?.dataset);
    return ++count < 10;
  },
  streamRequest,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. Save large frames one at a time to limit memory. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('imaging', streamRequest)) {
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
}, streamRequest);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `bidsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Owned parser, schema-derived types and dataset resolver. [integration.json](integration.json) maps public imports and shared infrastructure. See [BIDS.md](../../../docs/files/BIDS.md) for minimal setup, native methods, byte/clock limits, schema source/license, validation and remaining boundaries.

No filesystem traversal, remote-link fetching, image decoding, backend dependencies or automatic downloads. `.api` exposes the canonical native dataset tools. Sources belong to the caller. Metadata syntax/type checks do not establish full BIDS conformance or patient/device identity.

<!-- generated driver guide -->

## BIDS dataset metadata and provenance

Selected import: `health-codec/files/bids`. Browser, worker and Node compatible; no filesystem, network, scanner SDK, YAML package or third-party runtime is imported. This is a read-only dataset inventory and sidecar resolver. Image, EEG, NIRS and other payload readers remain separate imports.

```js
import { openBidsDataset, bidsBrowserFiles } from 'health-codec/files/bids';

// Files from an explicit browser directory selection; pass its actual leading folder name.
const dataset = await openBidsDataset(
  bidsBrowserFiles(Array.from(input.files), 'my-dataset'),
);
const scan = await dataset.metadata(
  'sub-01/func/sub-01_task-rest_bold.nii.gz',
);
console.log(scan.data.EchoTime, scan.origins.EchoTime?.path);
await dataset.close();
```

For uploaded, remote or host-owned files, supply `{path, source: {size, read(offset, length, signal)}}` entries. `path` is relative to exactly one explicitly selected dataset root. `bidsBlobFile(path, blob)` adapts a File/Blob without reading it. `binaryFile(bytes)` from `health-codec/files/binary` adapts owned bytes. A custom source is trusted host code: it must honor offsets, lengths and cancellation, and must implement its own authentication, transport and source consistency policy. No URL in dataset contents becomes a fetch permission.

## Common workflow and native access

```js
import { createHealthApi } from 'health-codec/api';
import { bidsDevice } from 'health-codec/files/bids';

const dataset = createHealthApi({ study: bidsDevice() }).device('study');
await dataset.setup(files); // explicit array of {path, source}
const result = await dataset.getImaging({
  path: 'sub-01/anat/sub-01_T1w.nii',
});
if (result.status === 'ok')
  console.log(result.data.imaging.data.Manufacturer);
const native = dataset.api.connection();
native.reference('bids:raw:sub-01/anat/sub-01_T1w.nii');
await dataset.disconnect();
```

`getImaging` returns the native metadata/provenance result; it does not load pixels or imply a modality. The same resolver handles supported BIDS filename syntax for EEG, NIRS, motion and other data. `.api.connection()` exposes `metadata`, `associated`, `reference`, `file`, `description`, `paths`, `unparsedPaths`, `closed` and `close`. `stream('imaging', [{path}, ...])` resolves the supplied finite list one item at a time under consumer demand. There is no directory polling, queue, prefetch, cloud login or acquisition control.

The generic server's existing 8 MiB encoded-result ceiling still applies. Raw JSON, parsed metadata and provenance together can exceed that limit before a direct reader's configured byte ceiling. Use the direct API or an explicitly bounded host route for larger results; the server does not silently drop source documents to make them fit.

## What is typed and checked

The pinned BIDS **1.11.2**, schema **2.0.0**, contains **451 metadata definitions**, producing **441 distinct JSON field hints** and **35 filename entity hints**. Types retain modality-specific alternatives: `EchoTime` can be a number or number array; source links, spatial references, electrode-coordinate dictionaries, hardware/software filters, generated pipelines and nested container metadata retain their native forms. Every generated field includes source descriptions and units where supplied. `BidsDatasetDescription` requires `Name` and `BIDSVersion`; derivative datasets require nonempty `GeneratedBy` at runtime. Dataset versions are retained and are not rewritten to the reader's version.

Known field validation covers primitive/array/object shapes, integer constraints, enums, required nested properties, item counts and numeric bounds. Unknown keys and values are preserved at every level; top-level custom keys are also listed in each document's `unknownFields`. Returned parsed values and provenance are frozen. Exact, owned `raw` UTF-8 bytes remain separately available for each loaded JSON document, including `dataset_description.json`.

This is **not a full BIDS validator**. It does not evaluate modality/suffix applicability, all schema format expressions, conditional selectors, required acquisition fields, tabular columns, file collections, uniqueness across equivalent formats, cross-modality relationships or complete derivative rules. Entity ordering and value syntax are checked; suffix membership is deliberately not used to claim conformance. `unparsedPaths` lists inventory files outside the entity/suffix parser's syntax profile, including special files such as `dataset_description.json` and README. They remain available for explicit file access but cannot become inheritance candidates. Use a dedicated BIDS validator before claiming dataset conformance.

## Inheritance and provenance

An applicable sidecar must share the target suffix, sit in its directory or an ancestor, and contain an exact matching subset of target entities. Labels with `+` and zero-padded indices remain lexical values; no partial-label matching or numerical index normalization occurs. Participant/session directory scopes must agree with filename entities.

For JSON, one applicable sidecar is allowed at each directory level. Multiple candidates at a level raise `ambiguous` before content reads, even when keys do not overlap or one filename appears more specific. Files load root to leaf. Each lower top-level key replaces the previous value wholesale; nested objects are not recursively merged and absent keys do not remove inherited values. `origins[key]` contains the final path and its earlier `overridden` paths, ordered root to leaf. `sidecars` retains every applied document in that order. With no applicable sidecar the result has empty data and origins.

`associated(path, '.bvec')`, `associated(path, '.bval')` or another explicit non-JSON extension selects the nearest applicable same-suffix file without reading it. Same-level ambiguity still rejects. Changing suffixes to guess event/channel/physiology relationships is not performed; select those files explicitly from `paths`.

A nested `dataset_description.json` marks a dataset boundary. Metadata and file access below that boundary reject with `boundary`; explicitly open a new inventory relative to that dataset root. Ancestor metadata cannot leak into a derivative dataset through this resolver. No participant identity, acquisition match, registration, calibration or permission is inferred from a label or association.

## BIDS URIs and ownership

`reference('bids::sub-01/...')` returns `{kind:'local', dataset:'', path, exists}`. Named references require an own, nonempty string entry in `DatasetLinks` and return `{kind:'linked', dataset, base, path}`. A base may be relative, `file:`, HTTPS, DOI or another native string; the library does not concatenate, normalize, resolve a DOI, open a file, download a dataset or follow a link. `DatasetLinks['']` is rejected because the empty dataset identifier is reserved. A local reference describes inventory membership, not existence on a remote host or access authorization. Earlier plain relative paths in native metadata remain native strings; no current-dataset or participant-relative meaning is invented.

Portable file paths reject absolute paths, traversal/empty segments, backslashes, URI/query/fragment/percent syntax, controls, unpaired surrogates, Windows reserved names, trailing dots/spaces and more than 64 components/4096 code units. Inventory collisions include exact duplicates, case-only file/directory names and file/directory conflicts. This deliberately conservative portability profile is narrower than arbitrary URI-encoded paths. Sources remain caller-owned: `close` releases this logical resolver and aborts active JSON work, not shared files or host transports.

## Compose with NIfTI and existing backends

```js
import { openNifti, niftiValues } from 'health-codec/files/nifti';

const metadata = await dataset.metadata('sub-01/anat/sub-01_T1w.nii');
const recording = await openNifti({
  ...dataset.file(metadata.path),
  async close() {}, // the dataset's source is caller-owned
});
const block = await recording.readVoxels({ start: 0n, count: 64 });
const values = niftiValues(block);
await recording.close();
```

Use plain `.nii` for the range-source example. Compressed `.nii.gz` requires an explicitly selected decompressor, such as the existing separate `health-codec-node/nifti` file worker; the BIDS metadata reader does not inflate data. Its inventory does not replace native acquisition timestamps, NIfTI geometry, ISMRMRD encoding fields or scanner identifiers. Payload access and provenance remain separate explicit operations. [NIfTI](../../../docs/imaging/NIFTI.md), [raw ISMRMRD](../../../docs/imaging/ISMRMRD.md), [HDF5 containers](../../../docs/imaging/ISMRMRD-HDF5.md) and [newer MRD](../../../docs/imaging/MRD.md) document their own boundaries.

## Bounds, cancellation and efficiency

| Option | Default | Maximum |
| --- | --- | --- |
| `maxFiles` | 10000 | 100000 |
| `maxPathBytes` | 4 MiB total inventory UTF-8 paths | 32 MiB |
| `maxJsonBytes` | 1 MiB per document | 16 MiB |
| `maxTotalJsonBytes` | 8 MiB per metadata resolution | 64 MiB |
| `maxValues` | 100000 JSON keys and values per document | 1000000 |
| `maxDepth` | 32 JSON nesting levels | 64 |
| `timeoutMs` | 30000 per open/read operation | 120000 |

The inventory builds once and groups candidates by suffix/directory. Lookup visits only target ancestors and their suffix group. JSON documents are read sequentially with one active resolution, no content cache or prefetch; changes in caller-owned sources therefore remain the caller's consistency responsibility. Only root description JSON is read during open. Metadata results retain all source documents, so input byte ceilings are not process-memory estimates; parsed values, provenance, inventory strings and prefix indexes add overhead. Default file/path limits matter for very large inventories.

JSON is strict UTF-8 with no BOM, duplicate keys, trailing content, invalid escape/surrogate, NaN/Infinity or unsafe integer coercion. JSON numbers use IEEE-754 float64; unsafe integers and fractional tokens that round to integers are rejected, while other decimal fractions have normal float64 rounding. Raw text remains exact. Synchronous parsing is bounded; for large metadata sets run this selected module in a host worker or the existing server worker rather than on a UI thread. No automatic worker, filesystem walker or scanner/backend process is started.

Abort or timeout closes the logical dataset so a noncooperative source cannot accumulate multiple pending resolutions. Late read completions are fenced. CPU work is bounded and delivery deadlines are checked with a monotonic clock; an event-loop stall cannot make an expired result successful. The core cannot terminate arbitrary caller code or force its underlying I/O to stop. Returned `file(path)` reads are explicit caller-controlled ranges and do not inherit the JSON operation deadline; their host transport owns cancellation and byte budgeting. Errors contain a fixed `BIDS` code, never paths, metadata, URLs, patient values or credentials.

## Source and validation evidence

Source: [BIDS v1.11.2 release](https://github.com/bids-standard/bids-specification/tree/fbe1af9aa1fa1bb32811d0e5f4be4bee3130bc3b), [versioned compiled schema](https://bids-specification.readthedocs.io/en/v1.11.2/schema.json), [inheritance/URI rules](https://bids-specification.readthedocs.io/en/v1.11.2/common-principles.html) and [dataset provenance](https://bids-specification.readthedocs.io/en/v1.11.2/modality-agnostic-files/dataset-description.html). Schema material and generated descriptions are attributed to BIDS Contributors under [CC BY 4.0](LICENSE). The subset preserves all metadata definitions and filename entities; it does not bundle the complete validation rule engine.

One explicit schema discrepancy is corrected: the compiled 1.11.2 `Container` properties use `ContainerType`, `ContainerTag`, `ContainerURI` keys, while normative dataset-description text and examples use `Type`, `Tag`, `URI`. Both occurrences in the bundled metadata definitions are corrected to the documented serialized keys. This correction is reproducibly checked by `scripts/import-bids-schema.mjs SOURCE_SCHEMA --check`; generated types are checked by `scripts/generate-bids.mjs --check`. Neither script downloads or executes source code. The original schema SHA-256 and implementation digests are in [the evidence inventory](../../../evidence/coverage/bids-coverage.json).

Focused tests exercise the published inheritance example and synthetic edge cases, a synthetic NIfTI fixture, typed common handles and shared wire roundtrips. They establish this metadata boundary, not full validator agreement, producer-file acceptance, clinical validity or live hospital/scanner access. The README icon is original representative artwork, not an official BIDS logo.

Validation for this increment:105 focused checks passed (53 new core, 2 direct/worker HTTP, 50 affected). Strict local and remote consumers passed; the offline install checked128 isolated imports with zero optional backends and zero implicit downloads. The validation-only runtime projection is about 59 KB uncompressed; source descriptions remain in generated type hints and the licensed schema snapshot.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Imaging · Recording or file · Core · bidsDevice

`health-codec/files/bids` · [Type declarations](../../../dist/files/bids.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `bidsDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', files)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging(request)` | `result.data.imaging` |
| `device.subscribe('imaging', callback, streamRequest)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging', streamRequest)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof bidsDevice>;
type Settings = Parameters<Definition['setup']>[0];
type Driver = ReturnType<typeof bidsDevice>;

type SensorInputs = {
  files: Settings;
  request: Parameters<Driver['getImaging']>[0];
};
~~~

The typed function starts with `export async function runSensor({ files, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof bidsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Streams and recordings](../README.md#streams-and-recordings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
