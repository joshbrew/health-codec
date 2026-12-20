# Kistler observed single-device BioWare DAT

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../docs/motion/KISTLER.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Observed single-device BioWare DAT files**

Bounded selected reader/common/Node HTTP baseline checked. Other formats, vendor files and physical systems pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Set up and read once

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Pass the [connection or input settings](../../../docs/motion/KISTLER.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`mapping` uses `KistlerDatMapping`. `options` uses `KistlerDatDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { kistlerDatDevice } from 'health-codec/files/kistler';

const sensor = kistlerDatDevice(mapping, options);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `kistlerDatDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

Choose a metric and its request from the active configuration. This loop stops after ten readings or at the end of the stream.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Choose a stream enabled in this configuration');
}

let count = 0;
for await (const reading of device.stream(metric, request)) {
  if (reading.status !== 'ok') {
    console.error(reading.status);
    break;
  }

  console.log(reading.data);
  if (++count === 10) break;
}
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

### Other ways to connect or read

<details>
<summary>kistlerDatDevice · health-codec-node/kistler</summary>

**Node host** · `health-codec-node`.

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`mapping` uses `KistlerDatMapping`. `options` uses `{ profile, source, path }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { kistlerDatDevice } from 'health-codec-node/kistler';

const sensor = kistlerDatDevice(mapping, options);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', {});

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `kistlerDatDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `stats`, `close`, `metadata`, `read` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

Choose a metric and its request from the active configuration. This loop stops after ten readings or at the end of the stream.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Choose a stream enabled in this configuration');
}

let count = 0;
for await (const reading of device.stream(metric, request)) {
  if (reading.status !== 'ok') {
    console.error(reading.status);
    break;
  }

  console.log(reading.data);
  if (++count === 10) break;
}
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

</details>

<!-- end overview -->

[integration.json](integration.json) owns the selected file route and shared pointers.
[../../../KISTLER.md](../../../docs/motion/KISTLER.md) covers exact native layout,I/O,source
pins,limits and remaining acquisition/export contracts.

`types.ts` owns native expected structures and sanitized errors;`options.ts`
snapshots host configuration without I/O;`header.ts` reads the exact observed
single-device header;`reader.ts` uses the canonical binary/session owners for
finite bounded planar batches. Public entry:`health-codec/files/kistler`.
No native SDK,backend,worker or dependency is loaded by importing it.

`device.ts` supplies common profile/activity/explicit-unit channel views and
concrete native .api over one cursor. [../../../KISTLER-ROUTES.md](../../../docs/motion/KISTLER-ROUTES.md)
covers optional Node ownership and server setup;selected step2/3 complete.

[Selected baseline3/3 final audit](../../../docs/motion/KISTLER-AUDIT.md). Overall partial/gated;physical acceptance last.

<!-- generated driver guide -->

Current selected baseline: **3/3 complete**. [Final audit](../../../docs/motion/KISTLER-AUDIT.md) and [38-test evidence](../../../evidence/audits/kistler-final-audit.json). Earlier step1/step2 evidence below is historical. Overall vendor coverage remains partial/contract-gated.

Current selected **step2/3**: [common/native and optional Node workflows](../../../docs/motion/KISTLER-ROUTES.md), [route evidence](../../../evidence/audits/kistler-step2-audit.json). The step1 reader/source evidence below remains historical. Final audit is step3.

# Kistler: selected step1/3

`health-codec/files/kistler` provides an independent, bounded readonly reader
for **`observed-dll1-planar-f32-le`**, the single-device layout verified against
BTKData's pinned `DLL1.dat`. This is a file route, not live USB/Ethernet access
or a universal BioWare DAT parser. No driver, vendor DLL, BTK, Python or optional
backend is required by the shipped reader.

```js
import { openKistlerDat } from 'health-codec/files/kistler';

const recording = await openKistlerDat(blob, {
  profile: 'observed-dll1-planar-f32-le',
  source: {
    targetUserId: 'owner',
    connectionId: 'recording',
    deviceId: 'plate',
    transport: 'file',
  },
  batchRows: 256,
});

try {
  const header = recording.metadata(); // no sample read
  for (let batch; (batch = await recording.read()) !== null;) {
    // Eight original channels, unchanged polarity and units not inferred.
    const firstValueOfChannel3 = batch.values[3 * batch.rows];
    await save({ header, batch, firstValueOfChannel3 });
  }
} finally {
  await recording.close();
}
```

`save` is application logic. Source identity comes from host authorization,
never names, dates or device strings embedded in a recording. Browser input is
`Uint8Array | Blob | BinaryFileSource`, never an arbitrary filesystem path.
Uint8Array input is snapshotted once; Blob and external sources use bounded
exact ranges. External sources remain host-owned even after failure/close.

## Native output and indexing

`metadata()` returns `KistlerDatHeader`: original prefix/table words, dimensions,
general text/count/rate/resolution fields, device fixed words, all three native
strings, contact indices, geometry values, both z values, amplifier strings,
output value and all16 scale/range entries. Full `raw` includes every reserved
byte and string byte. `header.device.raw` shares the owned header buffer.
Strings use exact one-byte code points with no trimming, null removal, date
parsing or name reordering. Unknown words remain raw or explicitly named
`Word`, `Words` or `Values`; calibration semantics are not invented.

`read()` returns `KistlerDatBatch | null`:

- `source`, shared `header`, `rowStart`, `rows`, `done`.
- `layout:'channel-major'`, `shape:[8, rows]`.
- `values:Float32Array`, indexed as `values[channel * rows + row]`.
- `finite:Uint8Array` uses the same index,1 for finite and0 for nonfinite.
- `raw:Uint8Array` concatenates the eight exact original channel ranges.
- `ranges:[{channel,fileOffset,length,batchByteOffset}, ...]` identifies each
  original range; a batch is not represented as a contiguous file slice.

Raw bytes retain NaN payloads, signed zero and infinities. Finite flags do not
replace or repair values. BTK's original reader negates values and assigns
force labels/units; this reader preserves original polarity and performs no
label inference, summation, COP calculation, coordinate transform or scaling.
The native sample rate is metadata; row timestamps are not synthesized.

One finite cursor; no background acquisition, polling or retained sample history.
Each demand batch reads eight ranges sequentially under one deadline. Concurrent
read admission rejects `busy` without closing the active operation. At EOF,
`read()` returns null; a zero-row file produces no fabricated batch.
`metadata()` and reads reject after close. Close is idempotent and reports
`{forced,hostSourceClosed:false}`.

## Exact observed layout

Little-endian storage. Marker2 is observed, not asserted to be a documented
version or device count. The selected table shape is1×3 and channel count8.
Unknown markers, table shapes and channel counts reject as unsupported.

| Region | Layout |
| --- | --- |
| Prefix/table | 4 signed32 words; dimensions at16/20; table values at28/32/36; original separators/reserved bytes retained |
| General header at66 | channels0, rows4, unknown word8, resolution word12, Float64 sample rate16, seven words24..51, U16 word52, U16 text-byte-length54 |
| General text | Exact length-prefixed bytes; device header follows at122+length |
| Device fixed64 | All16 signed32 words retained; channels12, rows16, resolution24 and Float64 rate28 must match general fields |
| Device strings | Three U8-length-prefixed strings |
| Following92 | I32 contact start/end0/4; Float64 value8; I32 word16; four Float64 geometry values20..51; reserved52..75; two Float64 z values76/84 |
| Amplifier strings | Three U8-length-prefixed strings |
| Final368 | Float64 output0,16 Float64 scale entries8,16 Float64 range entries136,reserved264..367 |
| Samples | Eight planar Float32 channels, each `sampleCount` values; exact EOF required |

The setup checks duplicate counts/rates and exact total file size. Truncation
rejects; additional bytes/device blocks reject instead of silently discarding
them. BTKData's `BioWare17.dat` has a different table shape and more device data;
it is an explicit unsupported reference, not accepted as one plate.
Exact current exporter/serialized DAT and multi-device contracts need separate
audit before expanding this parser. The explicit profile selects this layout;
the reader cannot attest hardware/model provenance from file bytes alone.

## Limits, errors and ownership

| Setting | Default | Hard maximum |
| --- | --- | --- |
| batchRows | 256 | 4096 |
| maxRows | 1,000,000 | 10,000,000 |
| maxFileBytes | 256MiB | 8GiB |
| maxMemoryBytes | 64MiB | 256MiB |
| maxBatchBytes | 1MiB | 16MiB |
| timeoutMs | 15s | 300s |
| closeTimeoutMs | 2s | 30s |

The complete header is capped at64KiB before each allocation/read. Numeric
options must be safe integers; minimum batch bytes32 permits one eight-channel
row. Effective rows are bounded by both batch settings. Input backing storage
is checked before snapshotting; SharedArrayBuffer is rejected. Returned host
ranges must be exact, ordinary buffers with bounded backing storage. File size
is checked around reads; this is not an adversarial content-immutability proof.
Peak process RAM has not been measured or universally bounded.

`validateKistlerDatOptions` creates an inert frozen data-only snapshot. Unknown
options/accessors, malformed identity and invalid limits fail before I/O.
`KistlerError` exposes typed codes:input,format,capacity,truncated,unsupported,
aborted,deadline,busy,closed,transport. Errors contain only code and safe byte
offset, never file text/paths. Deadline or abort closes the parser and fences
late completion; it cannot cancel or close an external host implementation that
ignores its AbortSignal. Such a host remains responsible for releasing its source.

## Sources and validation

[Pinned BTK reader](https://github.com/Biomechanical-ToolKit/BTKCore/blob/d4c03aa9e354be16265d0efe0815c09b35abc642/Code/IO/btkKistlerDATFileIO.cpp)
and [original tests](https://github.com/Biomechanical-ToolKit/BTKCore/blob/d4c03aa9e354be16265d0efe0815c09b35abc642/Testing/C%2B%2B/KistlerDATFileReaderTest.h)
are inspected source evidence. They mark DAT support experimental and limited
to older BioWare files. Original code is not executed/copied or required at runtime.
[Pinned original DLL1 sample](https://github.com/Biomechanical-ToolKit/BTKData/blob/6aee093370ded0b6d649b36f75664c0e7a78d0a2/Input/KistlerDATSamples/DLL1.dat)
is development-only. Native strings/recordings and vendor manuals are not packaged.

13 focused tests, strict TypeScript consumer, independent Python stdlib reference
for every exposed header field /500 rows /4000 values /exact raw ranges, actual
Edge Blob/module-worker proof, and isolated core-package installation substantiate
the selected reader. [Machine-readable evidence](../../../evidence/audits/kistler-step1-audit.json).

Next, step2/3: common activity/profile and explicit-unit channel projections,
concrete native `.api`, optional readonly Node worker and canonical server hooks.
Direct DataServer COM, device-local Ethernet schemas, current/multi-device DAT,
BioWare text/DIFF/MARS exports, analog calibration and physical acceptance remain
separate contracts. The numbered queue keeps physical/device/account work last.
