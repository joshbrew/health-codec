# Neuroelectrics NIC LSL streams

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal typed workflow](#minimal-typed-workflow)
- [Four separate profiles](#four-separate-profiles)
- [Exact data, events and native tools](#exact-data-events-and-native-tools)
- [Metadata, bounds and ownership](#metadata-bounds-and-ownership)
- [Browser, server and evidence](#browser-server-and-evidence)

</details>
<!-- end guide navigation -->

The LSL branch of Neuroelectrics direct **step 2 is implemented**. This complements
[NIC TCP](NEUROELECTRICS-TCP.md) and [EASY/INFO files](NEUROELECTRICS.md).
[Selected NEDF recording formats](NEUROELECTRICS-NEDF.md) are now implemented,
completing direct step 2. The selected direct work is **3/3 complete**; the [final audit](NEUROELECTRICS-AUDIT.md) records SDK/control and variant exclusions.

## Minimal typed workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { neuroelectricsLslDevice } from 'health-codec-node/neuroelectrics/lsl';

const eeg = createHealthApi({
  eeg: neuroelectricsLslDevice(
    {
      kind: 'eeg',
      uid: observed.uid,
      sourceId: observed.sourceId,
      channels: observed.channels,
      unit: 'microvolts',
    },
    { libraryPath: host.liblslPath, source: host.sourceIdentity },
  ),
}).device('eeg');

await eeg.start({});

try {
  const result = await eeg.getEeg();
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
  const correction = await eeg.api.connection().clockCorrection();
} finally {
  await eeg.disconnect();
}
```

`observed` contains the exact selected live descriptor: UID, source_id and every
channel `{ key, label, unit }` in wire order. The existing host resolver can list
descriptors, but registration never automatically chooses a name, first match,
model or source-ID suffix. Native registration pins the UID and requires full
XML at start. Import/construction starts no process or optional backend.
The trusted host selects the runtime and wearer/device identity. Remote setup
accepts `{}` and cannot replace the source, UID, library or profile.

## Four separate profiles

The [archived vendor NIC contract](https://ne-wiki.netlify.app/index.php/interacting_with_nic)
defines these outlet types. Names can change in NIC; the adapter does not pin a
default name or derive a MAC/source ID. These are historical profiles, not a
claim that every current NIC/firmware version emits the same schema.

| `config.kind` | Exact type / format | Nominal Hz / rows | Common getter |
| --- | --- | --- | --- |
| `eeg` | `EEG` / float32 | 500 / 8, 20, 32 | `getEeg()` |
| `accelerometer` | `Accelerometer` / float32 | 100 / 3 | `getAccelerometer()` |
| `events` | `Markers` / int32 | 0 irregular / 1 | `getEvents()` |
| `quality` | `Quality` / float32 | 1 / 8, 20, 32 | `getProfile()` |

Each definition owns one explicitly started outlet/inlet. Put the desired
definitions in a single `createHealthApi({ eeg, motion, events, quality })` tree
and start the needed handles. Unused definitions allocate no inlet or native
process. Independent source clocks/rates/cursors remain independent: there is
no hidden merge, resampling, interpolation or shared sample-index assumption.
The existing isolated host uses one process per started inlet.

All profiles require explicit observed channel labels, keys and native unit
strings; complete native rows survive in raw. The EEG interpretation unit must
be `microvolts`, `uV` or `µV`; these are the same physical scale, with no numeric
conversion. A contradictory native physical unit fails readiness. Missing
native units stay `unknown` in the raw descriptor. Their interpretation is an
explicit host-selected profile assertion, reported in `unitProvenance`.

Motion additionally requires `unit` and `axes: { x: channelKey, y: channelKey,
z: channelKey }`. The archive does not specify a universal acceleration unit or
axis order, so neither is guessed. Quality requires `unit: 'device-native'` and
preserves original numeric measurements; it supplies no invented impedance
conversion, grade, threshold or clinical interpretation.

## Exact data, events and native tools

`raw` is `{ batch, neuroelectrics }`. The batch retains source identity,
stream/clock IDs, increasing sequence, nominal rate, original Float64 LSL sample
timestamps, complete native rows and queue evidence. EEG, motion and quality
rows remain Float32; event codes remain Int32 without an intermediate float32
conversion. NaN/Infinity signal values and repeated/regressing source timestamps
remain original. Sequence gaps remain gaps, duplicate/backward sequences fail.

The common EEG/quality signals retain stream identity, sequence, unit, native
nominal rate, timestamps and full ordered channel arrays. Motion returns
`x/y/z` arrays with the explicit mapping. Projected arrays share owned raw
storage; later reuse of a host/gateway buffer cannot mutate earlier results.
No filtering, rereferencing, clipping or receiver DSP is applied.

Each irregular marker sample becomes a canonical event, **including code zero**,
held codes, negative codes and int32 extremes. Its clock is
`{ kind: 'device', value: nativeTimestamp, unit: 's', clockId }`; the code system
is `neuroelectrics-nic-marker`. `neuroelectricsLslEvents(raw)` supplies the same
bounded projection. Unlike TCP/EASY per-sample marker columns, an irregular
LSL sample is itself an event, so zero is not treated as a silent placeholder.
No automatic descriptions or stimulation meanings are assigned.

`.api.connection()` retains the concrete native inlet's read/descriptor/close
tools and `clockCorrection()` evidence. Correction is source-to-local LSL clock
evidence, never a UTC mapping; requesting it does not rewrite data timestamps.
No marker outlet, NIC recording or stimulation control is exposed by this inlet.
Strict type hints expose only the configured common getter and its precise raw
Float32/Int32 shape. Host-only native methods are not remotely callable unless
the application separately defines an explicit command allowlist.

## Metadata, bounds and ownership

Readiness requires exact UID/source_id/type/format/rate/count and explicit row
labels/units, with original bounded XML retained. Native libraries can generate
fallback labels and `unknown` units where the publisher has no channel metadata;
the host supplies those observed rows explicitly. Absent channel XML is allowed.
If channel rows are present, their count must be complete and any supplied
label/unit must agree with the native descriptor. Partial/duplicate/nested or
contradictory metadata fails. Unknown XML extensions remain in the original XML.
DTD/entities, namespaces and unreviewed attribute-bearing schemas are rejected.

The shared LSL profile implementation now supports exact int32 snapshots and
optional channel fields; existing float32/string profile requirements remain
unchanged. Whole backing allocations are charged before copying. Bounds are:

| Resource | Default / maximum |
| --- | --- |
| Common samples per pull | 4096 / 65536 |
| Aggregate native values | 262144 / 1048576 |
| Retained input / owned output | Each 8 MiB / 64 MiB, checked separately |
| XML | 32768 characters, 65536 UTF8 bytes; depth 16/events8192 |
| Native inlet batch | 128 / 2048; native channel-value product at most 65536 |
| Native ring capacity | 4096 / 65536 samples; minimum 128 |
| Native request deadline | 10s / 120s; minimum 100 ms |
| Native idle lease | 10s / 60s; minimum 1s; no automatic keepalive |

One consumer owns an inlet cursor. Normal getter/iterator return releases the
reader; abort, invalid source data and disconnect close only the owned inlet.
Cross-profile borrowing and reopening a consumed inlet object fail before
another owner's connection can be closed. Empty pulls use the common bounded
backoff only while requested; there is no extra prefetch/queue in the adapter.
Native liblsl receiver threads/ring behavior remain native: queue capacity flags
are not exact overwritten counts and `droppedSamples` remains null. Caller
history and SDK/network buffers are outside the per-pull budgets. Unconfirmed
cleanup remains visible in `.api.lastCloseResult`.

## Browser, server and evidence

`health-codec/local/neuroelectrics/lsl` exports the same pure profile definition
for an injected inlet/gateway inside a browser module worker. It uses
`neuroelectricsLslSourceDevice(config, { connect })`; it does not implement raw
browser LSL multicast. `health-codec-node/neuroelectrics/lsl` supplies the optional
existing isolated liblsl inlet. LSL binaries and FFI remain host-installed and
lazy; neither is bundled or automatically downloaded.

The same definition runs in the existing authenticated acquisition-worker
HTTP/socket server. Tests preserve all four data shapes, original XML, exact
int32 codes and timestamps through canonical health wire v1. An offline
core+Node-only tarball install exercises this path without optional backends or
workspace links. Four separate actual liblsl 1.17.7 C outlet/inlet proofs check
the native path with original synthetic publishers. A real browser module
worker verifies all four pure contracts. No Neuroelectrics SDK or headset was
used, and the complete test suite was not rerun.

See [LSL audit](../../evidence/audits/neuroelectrics-lsl-audit.json) for counts and evidence, and
[native format audit](../../evidence/audits/neuroelectrics-format-audit.json) for pinned vendor-reader
sources. Selected NEDF1.2/1.4 EEG/optional tracks are implemented; SDEEG needs a usable exact byte contract.
Current NIC2/model/firmware/platform/clock calibration and sustained performance
remain physical acceptance work at priority 1, last. The current
[vendor manual](https://www.neuroelectrics.com/api/downloads/NE_P3_UM004_EN_NIC2.1.0_1.pdf)
describes LSL as an explicit NIC protocol setting; this API does not change it.
