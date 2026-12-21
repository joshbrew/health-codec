# SMARTING markers and recordings

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Receive a selected marker outlet](#receive-a-selected-marker-outlet)
- [Recordings use the canonical format readers](#recordings-use-the-canonical-format-readers)
- [Data loss and direct hardware requirements](#data-loss-and-direct-hardware-requirements)
- [Evidence and next step](#evidence-and-next-step)

</details>
<!-- end guide navigation -->

Selected direct **step 2 is complete**. This guide covers its marker and recording routes.
The selected baseline is now **3/3**; see the [final scope audit](SMARTING-AUDIT.md).
This increment adds checked observed LSL marker inlets, verifies the existing standard
BDF/XDF paths, and audits direct SDK/protocol requirements. The final model,
source and resource audit is complete. No vendor-wide hardware acceptance is claimed.

## Receive a selected marker outlet

```ts
import { createHealthApi } from 'health-codec/api';
import { smartingLslMarkerDevice } from 'health-codec-node/smarting';

const markers = createHealthApi({
  markers: smartingLslMarkerDevice(observedMarkerPins, {
    libraryPath: host.liblslPath,
    source: host.markerSource,
  }),
}).device('markers');

await markers.start({});

try {
  const result = await markers.getEvents();
  if (result.status === 'ok') consume(result.data.events, result.raw);
} finally {
  await markers.disconnect();
}
```

`observedMarkerPins` contains exact observed `uid`, `sourceId`, `name`,
`type: 'Markers'`, `sampleRateHz: 0`, `format: 'string' | 'int32'`, and one
`channels: [{ key: 'channel:0', label, unit }]` row. Supply the actual receiver
metadata, including fallback labels/units if the publisher omitted them.
Literal format preserves string/number code and raw array hints. Type/rate/format,
UID/source ID/name, ordered row and original XML are checked before readiness.
No default publisher name or device identity is selected.

The [vendor marker article](https://support.mbraintrain.com/how-to-visualize-markers-in-the-smarting-streamer-sent-from-another-pc-via-lsl-protocol)
has prose that differs from its executable MATLAB example. The example uses an
arbitrary name, type `Markers`, one irregular `cf_string` channel. This adapter
follows that functional profile and validates the actual observed name. **String
is the documented example; Int32 is explicit interoperability**, not a promise
that every SMARTING streamer accepts or publishes Int32 markers. Selected streams
can originate in experiment software rather than the headset.

For browsers/explicit gateways, use `smartingLslMarkerSourceDevice` from
`health-codec/local/smarting` and supply `connect(input, signal)`. Numeric
[SMARTING data](SMARTING.md) remains a separate outlet/handle. The native Node
factory reuses the same inert definition helper and optional isolated liblsl host.

| Access | Expected output |
| --- | --- |
| `getEvents()` / `stream('events')` | One canonical `HealthEvent` per source sample. `clock` is `{ kind: 'device', value: originalSeconds, unit: 's', clockId }`; `code` is `{ system: 'smarting-lsl-marker', value }`. Literal format narrows value to string or number. |
| `raw.batch.channels[0].values` | Original strings in an owned frozen array, or original signed Int32 words in an owned Int32Array. No Float32 conversion. |
| `raw.batch.timestamps` | Owned original Float64 source seconds. Repeats/regressions survive; nonfinite timestamps fail. No UTC or time-correction substitution. |
| `raw.smarting` | Checked descriptor/full bounded original XML, marker profile, opaque-code interpretation and selected-publisher provenance. Unknown extensions remain in XML. |
| `smartingLslEvents(reading, maxEvents?)` | Pure projection over an existing reading; does not pull or advance an inlet. |
| `.api.connection()` | Full concrete native/gateway inlet tools, including native reads, explicit clock-correction evidence and close. No invented hardware marker/configuration methods. |

Empty strings, whitespace, Unicode, embedded NUL, JSON-looking strings, numeric
zero, signed Int32 limits and held values remain separate events. There is no
trimming, JSON/number parsing, code translation, edge filtering or deduplication.
Sequence gaps remain observable; repeated/regressing batch sequence numbers fail.
Other getters are unavailable on a marker handle. EEG and marker clocks/cursors
are independent; common source attribution does not synchronize streams.

Default event cap is 4096 per pull, maximum 65536. Sample cap is also applied;
overflow fails before publication. A native pull may already have consumed the
batch, so there is no automatic retry or truncated event result. Existing
8 MiB-default/64 MiB-maximum snapshot backing/output budgets, value/sample caps and
32768-character XML bound apply. Strings count slots plus UTF16 storage; native
liblsl also has its existing UTF8 batch limits. No prefetch/history/sample queue,
poller, per-event worker message or new backend is introduced. Existing single-use
profile claims, abort, late-ready cleanup and close receipts remain authoritative.
The unchanged canonical health wire v1 carries raw strings/typed arrays and events.

## Recordings use the canonical format readers

The [vendor format guide](https://support.mbraintrain.com/faq/file-format-data-storage)
lists XDF and BDF. It distinguishes LSL-containing XDF from UDP-related BDF use,
and identifies BDF for supported on-device recordings. These statements establish
containers, not a universal montage, status bit layout, SDK byte ABI or clock origin.
There is one implementation per standard format; no SMARTING-specific duplicate
parser, renamed file format or extension-based hardware decoder is added.

### BDF and the common API

```ts
import { createHealthApi } from 'health-codec/api';
import { edfDevice } from 'health-codec/files/edf-device';

const board = createHealthApi({
  board: edfDevice(actualHeaderMapping, {
    source: host.fileSource,
    format: 'bdf',
    physical: false,
    open: (file: File) => ({ input: file }),
  }),
}).device('board');
await board.start(selectedFile);
// Use getEeg()/streams and finally disconnect(),as with other finite sources.
```

`actualHeaderMapping` pins each selected `signalIndex` and exact `label`, such as
`{ eeg: [{ signalIndex, label }] }`. It does not infer physiology from names.
All record signals/header metadata remain in raw; mapped common getters share a
finite record cursor. Original signed 24 BDF digital counts, unequal channel rates,
prefilter/calibration declarations, record timing and header bytes remain explicit.
`physical: false` omits calibrated arrays; optional physical output uses the file's
own affine header calibration, not guessed device gain. `events: true` exposes
standard TAL text annotations when actually present. Ordinary status-channel words
are retained as native data; no vendor-specific status mask or trigger width is
guessed. Checked EOF and original file cleanup receipts remain unchanged.

### XDF retains streams and clock observations

```ts
import { readXdf } from 'health-codec/files/xdf';

for await (const event of readXdf(selectedFile, { requireFooters: true })) {
  consume(event);
}
```

The canonical typed union includes file/stream headers, native samples, independent
clock-offset observations, footers, boundaries, unknown raw chunks and final
completeness evidence. Original stream XML supplies observed channel metadata;
sample formats narrow values to the correct typed array or string array. Native
Int64 remains bigint, opaque marker text stays text, unknown streams are not lost.
Missing timestamps remain NaN with `timestampPresent: 0`; no interpolation,
dejitter, reordering, correction or UTC mapping is performed. Clock observations
are evidence, not an automatically applied synchronization transform.

Use existing [recording workers](../files/FILES.md) when parsing off the UI thread.
Set file/chunk/sample/string budgets explicitly for the application's workload;
Blob/range sources stay lazy. Default format-reader limits differ from the live
LSL snapshot limits. These synthetic standard-file checks establish compatibility
with supported containers, not acceptance of an actual vendor recording/export.

The vendor's [conversion note](https://support.mbraintrain.com/can-xdf-or-bdf-files-be-converted-to-edf-format)
warns that EDF conversion can reduce precision and alter marker representation/
timing. Preserve the original file. No native BDF/XDF-to-EDF converter is added or
claimed lossless, and the reader never undoes source processing.

## Data loss and direct hardware requirements

[Vendor data-loss guidance](https://support.mbraintrain.com/faq/data-loss-monitoring)
describes application counters and Android repetition of the last sample during
some Bluetooth loss. Repeated values or flat lines alone do not establish a loss
count or distinguish filled samples from measured ones. This library keeps them
unchanged. No app counter, valid-sample mask or fill provenance is invented unless
an exact native schema supplies it.

The [SDK/download listing](https://mbraintrain.com/download/) requires an email
step for SDK downloads; detailed guides also expose role checks. No form was
submitted or authenticated material downloaded. Reviewed public pages do not
supply current C/CLI declarations, callback/lifetime/error ABI, direct serial/BLE
frame/CRC/command schemas, a complete UDP trigger packet specification or
model-specific stored status/loss layouts. These remain specification/access
requirements. Bluetooth COM-port setup guidance is not a byte decoder; a generic
UDP mention is not permission to guess ports, endian order or command bytes.
No SDK placeholder success, discovery, hardware control or hidden polling is shipped.

## Evidence and next step

[Step-2 audit](../../evidence/audits/smarting-step2-audit.json) records 36 focused checks: 11 marker core,
13 numeric regressions, two canonical recording checks, four Node/server checks,
four actual liblsl C outlet/inlet formats, one real browser worker and one offline
two-package install. Strict core/Node consumers prove marker code/raw types and
native method hints. Synthetic sources/files are not vendor recordings; no
physical headset or vendor SDK was used. Backend loading remains optional.

SMARTING selected baseline is **3/3**. [Step 3](SMARTING-AUDIT.md) records final model/source/resource
scope and remaining SDK/UDP/status contracts. Actual model/runtime/OS/firmware,
processing/calibration, clock/loss/throughput acceptance stays priority 1, last.

The final audit also checks native channel `name` when `label` is absent, with
explicit-label precedence. Original metadata and strict XML limits are retained.
