# Clarius metadata, IMU and per-frame gain

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Native metadata fields](#native-metadata-fields)
- [IMU: all fields, one record per demand](#imu-all-fields-one-record-per-demand)
- [Familiar device handles](#familiar-device-handles)
- [Per-frame TGC](#per-frame-tgc)
- [Streaming, callbacks and limits](#streaming-callbacks-and-limits)
- [Validation and next work](#validation-and-next-work)

</details>
<!-- end guide navigation -->

**Sidecar increment 2 complete; Clarius selected baseline 3/3 complete.** These readers complement [raw recording playback](CLARIUS.md). They use the same `health-codec/files/clarius` entry without loading YAML packages, Python, a Clarius SDK or a device connection. The [Cast callback adapter](CLARIUS-CAST.md) and [optional native SDK host](CLARIUS-NATIVE.md) are separate selections. [Source pins](../../src/integrations/clarius/sidecar-source.json) · [sidecar increment audit](../../evidence/audits/clarius-step2-audit.json).

```js
import {
  parseClariusMetadata,
  checkClariusMetadata,
  openClariusRaw,
} from 'health-codec/files/clarius';

const metadata = parseClariusMetadata(selectedMetadataText);
const recording = await openClariusRaw(selectedRawFile, { kind: 'rf' });
checkClariusMetadata(recording.header, metadata); // Explicit same-capture structural check.
console.log(metadata.native.probe, metadata.native.lines, metadata.native.roi);
console.log(metadata.quantities['sampling rate']); // E.g. {value:60,unit:'MHz',raw:'60 MHz'}.
await recording.close();
```

The parser retains the original text, native field names, unknown extensions, fractional receive/transmit element positions, ROI and compound metadata. Known field shapes are checked when present. Optional fields remain absent; missing data is not filled with zero or inferred defaults. Quantities retain native value/unit spelling without rescaling. Sampling rate comes from that stream's metadata, never a depth-based table. ROI is not applied as an implicit crop, and lines are not scan-converted or reinterpreted as pixels.

`checkClariusMetadata` compares only explicitly present frame count, size fields and line count against the selected raw header. Sample-size units must be bytes or be unlabelled numeric values; it does not convert bits to bytes. It returns the checked field names without overwriting either input. It cannot establish capture identity, ownership, firmware compatibility or physical calibration.

## Native metadata fields

| Field | Preserved shape / meaning |
| --- | --- |
| `software version`, `iso time/date` | Original scalar/string; dates remain text |
| `probe` | Elements, native pitch and radius, plus unknown fields; 13.1 documents pitch in µm and curved-probe radius in mm |
| `frames`, `size` | Frame count; samples per line, number of lines, native sample-size token |
| `frame rate`, `transmit frequency`, `sampling rate` | Native numeric/unit token, also exposed through `quantities` |
| `imaging depth`, `focal depth` | Native numeric/unit token, also exposed through `quantities` |
| `delay samples` | Leading acquisition-delay sample count; samples are not trimmed or time-shifted |
| `type`, `compression` | Native text, not a command to select modes or load a decompressor |
| `tgc` | Unedited nominal curve text and parsed depth/gain points in `nominalTgc` |
| `lines` | Fractional `rx element`, `tx element`, and original angle/unit token |
| `compound`, `roi` | Native nested metadata, including start/end line/sample fields when supplied |

The supported dialect is the manufacturer's string-keyed block/flow maps, sequences and scalar records. Clarius's concatenated TGC pairs are handled as their native special syntax. Unknown supported fields remain frozen native data. Duplicate keys, malformed Unicode/flow structure and wrong known-field shapes fail visibly. Tags, anchors, aliases, merge keys and multiline scalar syntax are explicitly unsupported; this is not a general YAML loader. Plain dates stay strings; boolean values use true/false rather than interpreting arbitrary words such as `yes`. Unsafe lexical integers retain bigint, and explicit `.nan`/`.inf` tokens retain native special numbers. Full text preserves lexical spellings.

## IMU: all fields, one record per demand

```js
import { openClariusSidecar } from 'health-codec/files/clarius';

const imu = await openClariusSidecar('imu', selectedImuFile, {
  onRecord: async (record) => {
    await saveSample(record.native, record.timestampNs); // Your callback.
  },
});
const sample = await imu.read();
if (sample.record) {
  console.log(sample.record.accelerometer, sample.record.gyroscope);
  console.log(sample.record.magnetometer.unit); // 'unresolved' by default.
  console.log(
    sample.record.native.orientation,
    sample.record.native.temperature,
  );
}
await imu.close();
```

The native IMU YAML includes timestamp, nine sensor axes, roll/pitch/yaw, temperature, `orientation` with q0/q1/q2/q3, and stationary state. Unknown additions remain available too. These records are not squeezed into the smaller live SDK callback tuple. Numeric values remain unrounded. The reader does not normalize quaternions, apply display/model rotations, subtract gravity, recompute Euler angles or invent temperature/Euler units.

Accelerometer values retain the documented gravity-normalized source unit, `g-normalized`; gyroscope values retain `rad/s`. The pinned IMU README describes magnetometer Gauss while the Cast header describes normalized earth field (T/T). The default remains **unresolved**. A host that has established its exact source can set `magnetometerUnit: 'gauss'` or `'earth-field-normalized'`; this changes the label/provenance only and does not convert values. `magnetometerUnitSource` records whether that label came from the caller. Remote setup cannot override a host-pinned policy.

Timestamps are exact integer nanoseconds in bigint, with no inferred epoch, fixed sample interval or resampling. Repeated/reversed values remain in source order. Orientation components stay native q0..q3 without aliases. Euler and temperature values remain accessible through the full native record; a common temperature getter is not advertised without an established unit.

## Familiar device handles

```js
import { createHealthApi } from 'health-codec/api';
import { clariusSidecarDevice } from 'health-codec/files/clarius';

const api = createHealthApi({
  imu: clariusSidecarDevice('imu', {
    open: ({ file }, signal) => ({ input: file }),
  }),
});
const device = await api.device('imu').start({ file: selectedImuFile });
const result = await device.getEvents(); // One complete correlated IMU record.
if (result.status === 'ok' && result.data.events) {
  console.log(
    result.data.events.accelerometer,
    result.data.events.native.orientation,
  );
  console.log(result.raw.record.raw); // Exact native document slice.
}
await device.disconnect();
```

The selected kind controls available methods:

| Kind | Common getters |
| --- | --- |
| `metadata` | `getProfile()` |
| `imu` | `getEvents()`, `getAccelerometer()`, `getGyroscope()`, `getMagnetometer()` |
| `tgc` | `getEvents()` |

Each getter consumes one record; separate getters do not secretly reuse a cached IMU sample. Use `getEvents()` or native `read()` when all axes and orientation must come from the same timestamp. Axis fields missing from a partial native record remain undefined. `.api.connection()` preserves read/stats/close and `.api.source()` retains concrete custom range-source tools. The host opener can return `{input,close}` to own an external file handle. Parser limits, callbacks and unit policy are fixed by the host definition, while setup retains the opener's concrete input type.

## Per-frame TGC

```js
const tgc = await openClariusSidecar('tgc', selectedTgcFile);
for (;;) {
  const reading = await tgc.read();
  if (reading.record) {
    console.log(reading.record.timestampNs, reading.record.curve);
    // Join to a raw frame only by exact timestamp in the explicitly selected same capture.
  }
  if (reading.done) break;
}
console.log(tgc.api.header()); // Native declared frame count and header text, no extra I/O.
await tgc.close();
```

Native `.tgc` and `.tgc.yml` content is selected explicitly rather than guessed from a path. Each timestamp row has an independent curve. Empty curves remain empty; no previous curve or nominal metadata curve is carried forward. Point order, depth/gain values and units remain unchanged, without interpolation or dB conversion. Header extensions and original header text remain available after the first read discovers them. A declared frame count is checked against rows, including at EOF. Full validation therefore requires consuming through EOF; stopping early does not validate the unseen tail. Malformed or extra rows fail rather than being silently discarded.

IMU and TGC have independent source record counts and clocks. The library does not pair them by index, invent a shared UTC origin or associate unrelated captures just because timestamps match.

## Streaming, callbacks and limits

Input is text, Blob/File, Uint8Array or a structural range source. Setup validates source/limits but reads no content; semantic parsing happens on demand. Blob/range inputs keep one bounded range chunk plus one physical line/document. Strings and arrays are snapshotted through the shared byte adapter; choose Blob/range input for large files. Records are not accumulated, sorted or indexed in memory. Generic HTTP transports have their own payload limits and serialization copies, independently of local parser limits.

Defaults are 64 MiB per source, 64 KiB range chunks, 1 MiB per document, 64 KiB per line, 200,000 YAML key/value nodes, depth 32, and 1,000,000 records. Configurable maxima are 1 GiB, 1 MiB chunks, 16 MiB documents, 1 MiB lines, 1,000,000 nodes, depth 64 and 10,000,000 records. TGC projection separately charges five values per point against the configured value budget. No unbounded record queue or general YAML backend is installed.

Raw document slices retain BOM, UTF8 text, CRLF/LF/CR and document separators. EOF can expose an uninterpreted blank/comment/separator `tail`; retain it along with record slices if reconstructing the full text. A final null/done reading is explicit where EOF is discovered after a separator or TGC row. Callbacks are awaited within the whole-read deadline and apply backpressure to decoding; they cannot wait on a reentrant read of the same session. Pausing after a record leaves no background parser or idle timer. Native counters count parsed records, not durable storage acknowledgements.

The canonical owned-file lifecycle provides deadline/abort/late-open cleanup and forced-close receipts. A callback/source operation that does not settle can produce `forced:true`; late completion cannot resume reads after closure. Direct custom sources remain host-owned unless a common opener supplies their close callback. Returned records remain caller-owned; disconnect releases the session's chunk/source/header references after owned work settles.

## Validation and next work

Fifteen new focused tests supplement the original sixteen raw tests. Independent PyYAML checks of seven pinned published sidecars cover three metadata documents, 960 geometry rows, 141 IMU samples and 37 TGC records. Only Clarius's non-YAML TGC scalar is quoted for that independent loader; original text is compared separately. PyYAML and published data stay in development reference storage and are not package dependencies or distributed recordings.

Strict concrete I/O hints, one-byte UTF8 fragmentation, 4,097 demanded IMU records without history, browser module worker, authenticated worker HTTP and isolated core-only installation checks cover the new route. Selecting raw playback alone excludes the sidecar parser from its bundle. The sidecar entry imports no device SDK, Node runtime or YAML package.

**Step 3/3 selected baseline complete:** Cast receive callbacks, optional native SDK host/gateway, Solum OEM separation and final coverage/resource audit are described in the [native guide](CLARIUS-NATIVE.md). Physical probe/App/SDK/firmware acceptance stays priority 1, last.
