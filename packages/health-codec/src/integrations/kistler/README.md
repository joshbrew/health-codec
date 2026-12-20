# Kistler observed single-device BioWare DAT

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../KISTLER.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Observed single-device BioWare DAT files**

Bounded selected reader/common/Node HTTP baseline checked. Other formats, vendor files and physical systems pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { kistlerDatDevice } from "health-codec/files/kistler"
import { kistlerDatDevice } from "health-codec-node/kistler"
~~~

<!-- end overview -->

[integration.json](integration.json) owns the selected file route and shared pointers.
[../../../KISTLER.md](../../../KISTLER.md) covers exact native layout,I/O,source
pins,limits and remaining acquisition/export contracts.

`types.ts` owns native expected structures and sanitized errors;`options.ts`
snapshots host configuration without I/O;`header.ts` reads the exact observed
single-device header;`reader.ts` uses the canonical binary/session owners for
finite bounded planar batches. Public entry:`health-codec/files/kistler`.
No native SDK,backend,worker or dependency is loaded by importing it.

`device.ts` supplies common profile/activity/explicit-unit channel views and
concrete native .api over one cursor. [../../../KISTLER-ROUTES.md](../../../KISTLER-ROUTES.md)
covers optional Node ownership and server setup;selected step2/3 complete.

[Selected baseline3/3 final audit](../../../KISTLER-AUDIT.md). Overall partial/gated;physical acceptance last.

<!-- generated driver guide -->

Current selected baseline: **3/3 complete**. [Final audit](../../../KISTLER-AUDIT.md) and [38-test evidence](../../../kistler-final-audit.json). Earlier step1/step2 evidence below is historical. Overall vendor coverage remains partial/contract-gated.

Current selected **step2/3**: [common/native and optional Node workflows](../../../KISTLER-ROUTES.md), [route evidence](../../../kistler-step2-audit.json). The step1 reader/source evidence below remains historical. Final audit is step3.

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
the selected reader. [Machine-readable evidence](../../../kistler-step1-audit.json).

Next, step2/3: common activity/profile and explicit-unit channel projections,
concrete native `.api`, optional readonly Node worker and canonical server hooks.
Direct DataServer COM, device-local Ethernet schemas, current/multi-device DAT,
BioWare text/DIFF/MARS exports, analog calibration and physical acceptance remain
separate contracts. The numbered queue keeps physical/device/account work last.
