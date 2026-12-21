# mBrainTrain SMARTING

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal workflow](#minimal-workflow)
- [Expected I/O](#expected-io)
- [Validation, ownership and bounds](#validation-ownership-and-bounds)
- [Vendor facts and remaining scope](#vendor-facts-and-remaining-scope)
- [Evidence](#evidence)

</details>
<!-- end guide navigation -->

The selected direct baseline is **3/3 steps complete**; the [final audit](SMARTING-AUDIT.md) records exact scope and remaining requirements. The implemented route is a checked,
**host-pinned numeric LSL adapter** for an observed SMARTING/mbtStreamer outlet.
It is not a universal manufacturer stream schema or a direct Bluetooth/SDK driver.
Exact model/runtime and physical acceptance remain separate.

[Marker handles and recording access](SMARTING-MARKERS-RECORDINGS.md) add opaque
string/Int32 events and reuse the canonical BDF/XDF readers. SDK/radio/UDP and
vendor-specific status/loss contracts remain explicit requirements.

## Minimal workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { smartingLslDevice } from 'health-codec-node/smarting';

const board = createHealthApi({
  board: smartingLslDevice(observedOutletPins, {
    libraryPath: host.liblslPath,
    source: host.sourceIdentity,
  }),
}).device('board');

await board.start({});

try {
  const result = await board.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
} finally {
  await board.disconnect();
}
```

`observedOutletPins` contains exact observed `uid`, `sourceId`, `name`, `type`,
`sampleRateHz`, `format: 'float32' | 'double64'`, and **every** ordered native
`channels: [{ key, label, unit }]`. Native receiver keys are `channel:0`,
`channel:1`, etc. Include motion and unknown auxiliary rows too. Discover/select
an outlet explicitly using the existing LSL discovery tools; do not select by a
model-name guess. Metadata is not authenticated hardware or wearer identity.

Add literal selections to enable the corresponding typed getters:

```ts
const selections = {
  eeg: { rows: ['channel:0', 'channel:1'], unit: 'uV' },
  gyroscope: {
    x: 'channel:2',
    y: 'channel:3',
    z: 'channel:4',
    unit: 'dps',
  },
} as const;
```

These positions illustrate a host mapping, not a vendor montage. Merge selections
into the pins using the actual observed order and units. Optional `accelerometer`
and `magnetometer` use the same axis shape. Each row can belong to only one metric;
unknown/duplicate rows, repeated axes and known native-unit contradictions fail
before connection. A native `unknown` unit remains unknown in raw; the supplied
interpretation has `unitProvenance: 'host-selected-row-map-native-units-retained'`.
No conversion or calibration is applied. Literal format/selections preserve
precise Float32/Float64 and supported-getter hints.

For browsers/gateways, use `smartingLslSourceDevice` from
`health-codec/local/smarting` and supply `connect(input, signal)` returning the
existing concrete inlet/gateway connection. Core never loads liblsl. Node options
are host-fixed; remote setup accepts only an empty object.

## Expected I/O

| Method/field | Output |
| --- | --- |
| `getEeg()` | Available with `eeg`: selected native rows in supplied order, explicit unit, source/stream/sequence/rate/clock and original Float64 timestamps. Value array type follows literal native format. |
| `getGyroscope()` / `getAccelerometer()` / `getMagnetometer()` | Available only with the corresponding selection: native `x`, `y`, `z` arrays and explicit unit, source/stream/sequence/rate/clock/timestamps/native metadata. |
| `getProfile()` | Always available: every native row. Unknown/quality/battery-like rows are not assigned invented meanings. |
| `raw.batch` | Complete canonical native batch: original numeric rows/labels/units, source timestamps/clock/stream/sequence and queue evidence. |
| `raw.smarting` | Profile `host-pinned-smarting-lsl`, checked native descriptor/full original bounded XML, original clock semantics, host mapping provenance and unknown publisher processing status. |
| `.api.connection()` | Concrete supplied/native inlet methods: `read`, `readFrame`, `clockCorrection`, `ready`, `close`; no invented SDK/configuration/marker commands. |
| `.api.stats()` / `.api.lastCloseResult` | Existing demand-driven pull counters and original cleanup receipt. Local closure does not prove headset acquisition stopped. |

All getters/streams share **one cursor**. EEG then gyroscope consumes successive
native batches. Use row arrays in a single returned raw batch when modalities
must cover exactly the same received samples. Projections share the owned raw
arrays. No history, automatic joining or independent polling is added.

Float64 values are never narrowed. Original NaN/Infinity signal words survive;
timestamps must be finite, but repeats/regressions are retained. Safe sequence gaps
remain observable without inventing lost-sample counts; repeated/regressing sequence
numbers fail. Receiver DSP is rejected rather than stripped. Publisher ASR,
filtering, interpolation and hardware state cannot be inferred or reversed.

## Validation, ownership and bounds

Readiness checks UID/source ID/name/type/rate/format/count and ordered native rows
against strict original XML. Complete, label/unit-only or absent channel XML is
accepted when explicitly pinned. Partial/duplicate/contradictory known rows fail;
unknown extensions survive in original XML. XML has no entity execution/network
access. Config and mutable readiness objects are snapshotted before async parsing.

| Bound | Default / maximum |
| --- | --- |
| Native rows | 1..256 |
| Samples per pull | 4096 / 65536 |
| Samples × all native rows | 262144 / 1048576 |
| Retained backing/output budget | 8 MiB / 64 MiB, each checked separately |
| Original XML | 32768 characters, shared bounded XML parser |
| Native queue/startup/deadline/lease | Existing LSL host bounds in [BRIDGES.md](../api/BRIDGES.md) |

Whole backing allocations count even for small input views. Each delivered batch
owns copied numeric arrays/timestamps; later source-buffer reuse cannot change it.
The adapter adds no prefetch/sample queue. Canonical cross-profile claims prevent
borrowing the same inlet between definitions. Existing pull ownership handles
abort, late-connect cleanup, idle cancellation and close receipts.

The Node definition is inert until start, then uses one existing optional isolated
liblsl process per selected outlet. No new backend, SDK download, install hook or
global poller is added. Bulk pulls/parsing can run in the acquisition worker; no
per-sample worker messages. Caller history and OS/native queues are outside these
JavaScript budgets. Canonical health wire v1 and authenticated HTTP/socket handles
are reused without another application format.

## Vendor facts and remaining scope

The [download page](https://mbraintrain.com/download/) lists separate classic and
PRO/PRO X software. Review found an email form for the SDK and email/account-role
checks for detailed guides. No form was submitted, account invented or authenticated
download accessed. Public LSL support does not define a universal row schema or SDK ABI.

Public [unit guidance](https://support.mbraintrain.com/what-are-the-units-and-scale-of-smarting-data)
provides classic EEG/gyro/impedance units, not every model's LSL encoding/order.
The [motion note](https://support.mbraintrain.com/what-is-the-sampling-rate-for-the-gyroscope-data)
explains publisher upsampling into the EEG stream. Actual observed rates/samples
remain unchanged; no separate 100 Hz track is reconstructed. Public
[filtering guidance](https://support.mbraintrain.com/does-the-smarting-system-apply-any-filtering)
and [manual-trigger guidance](https://support.mbraintrain.com/faq/manual-triggering-in-mbt-software)
remain separate from exact model-specific byte/schema contracts.

**Step 2 is implemented:** [opaque LSL markers and canonical BDF/XDF recording
compatibility](SMARTING-MARKERS-RECORDINGS.md), with explicit SDK/serial/BLE/UDP
specification requirements. Marker handles have typed getEvents/native inlet tools;
recordings reuse existing standard readers without guessed vendor status bits.

**Step 3 is complete:** [final model/source/resource audit](SMARTING-AUDIT.md),
including consistent native `label`/`name` metadata checks. Classic, S, PRO, PRO X,
Smartfones and Spectra names are not automatically accepted device profiles.
Exact SDK/radio/UDP/status specifications and actual physical/runtime/calibration/
processing/clock/loss/throughput acceptance remain explicit, priority 1, last.
Priority 6 now6/8; ProComp next, then HeartMath.

## Evidence

[smarting-coverage.json](../../evidence/coverage/smarting-coverage.json) records checks and pinned sources.
Mixed fixtures are explicitly host-authored, not vendor captures. Both formats
were exercised through actual liblsl 1.17.7 C outlet/inlet processes, a real browser
module worker and authenticated acquisition-worker HTTP. Offline installation uses
only core/Node, with no optional backend installed. Strict type consumers verify
precise array and selected-getter hints. Existing profile regressions are checked
because Float64 support extends the shared snapshot helper; previous float32,
string and int32 requirements remain unchanged. No physical headset/vendor SDK used.
