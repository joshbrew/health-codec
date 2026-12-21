# Neuroelectrics Enobio / Starstim recordings

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal common workflow](#minimal-common-workflow)
- [Companion metadata and motion](#companion-metadata-and-motion)
- [Exact outputs and native tools](#exact-outputs-and-native-tools)
- [Bounds, ownership and cancellation](#bounds-ownership-and-cancellation)
- [Node/server integration](#nodeserver-integration)
- [Sources and validation boundary](#sources-and-validation-boundary)

</details>
<!-- end guide navigation -->

`health-codec/local/neuroelectrics` reads the native ASCII `.easy` recording and its optional `.info` companion. This independent implementation adds no runtime dependencies, SDK, filesystem access, device discovery or downloads. Import it directly or run it inside your existing browser/Node worker. This entry supplies the EASY/INFO route. TCP, LSL and NEDF have separate entries linked below; SDEEG and SDK/control requirements are recorded in the [final scope audit](NEUROELECTRICS-AUDIT.md).

[Live NIC TCP](NEUROELECTRICS-TCP.md) now provides a separate continuous EEG/marker
route with explicit host settings. [NIC LSL](NEUROELECTRICS-LSL.md) also supplies four explicit live outlet profiles.
[Native NEDF](NEUROELECTRICS-NEDF.md) supplies a separate finite cursor over original
ADC/motion/stimulation/marker words. The EASY recording reader below remains finite replay.

## Minimal common workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { neuroelectricsDevice } from 'health-codec/local/neuroelectrics';

const board = createHealthApi({
  board: neuroelectricsDevice(
    { eeg: [{ label: 'C3' }, { label: 'C4' }] },
    { open: (file: File) => file.stream() },
  ),
}).device('board');
await board.start(selectedEasyFile);
for await (const result of board.stream('eeg')) {
  if (result.status !== 'ok') continue;
  consume(result.data.eeg, result.raw);
  consumeMarkers(board.api.events(result.raw));
}
await board.disconnect();
```

This example explicitly selects **two EEG columns with no motion/auxiliary columns**. Supply the actual recording layout. Every row must contain EEG columns, then optional X/Y/Z, optional AddSensor, marker and finally Unix milliseconds. No channel count, montage, additional-sensor type or motion unit is guessed from the filename or column count. Repeated labels are positional, not dictionary keys.

`getEeg()`, `getEvents()` and optional `getAccelerometer()` each reopen the source and return its **first bounded batch**. `stream('eeg' | 'events' | 'accelerometer')` replays it to finite EOF; there is no background polling or persistent cursor. An event getter returns an empty array when that first batch has no nonzero markers. Use `.api.events(raw)` / `.api.motion(raw)` on the same raw batch for synchronized signals and markers. Do not call separate replay getters expecting adjacent intervals.

## Companion metadata and motion

```ts
import {
  readNeuroelectricsInfo,
  neuroelectricsDevice,
} from 'health-codec/local/neuroelectrics';

const info = readNeuroelectricsInfo(await selectedInfoFile.text());
const definition = neuroelectricsDevice(
  {
    eeg: [{ label: 'C3' }, { label: 'C4' }],
    accelerometer: { unit: 'mm/s^2' },
    additional: { label: 'AddSensor' }, // only when this column actually exists
    info,
  },
  { open: (file: File) => file.stream() },
);
```

Motion appears in the exact handle's type only when `accelerometer` is supplied. Its unit is explicit because published vendor examples contain both `mm/s^2` and `mg` notations. Acquisition-rate metadata may report 100 Hz motion alongside 500 Hz EEG; output motion values remain aligned to the source recording rows. No deduplication, interpolation or acceleration conversion occurs. The optional additional sensor stays fully accessible in `raw.columns`; it is not assigned an inferred common metric.

The metadata parser retains exact decoded companion text, all colon-delimited fields with positions and ordered montage declarations. Typed optional facts include device/communication/software/firmware, info version, OS, SD file, additional-channel declaration, channel/record counts, nominal/effective rates, configured duration, source start time, units, packet-loss declaration and four filter declarations. Unknown sections, trigger-description tables and future fields remain in `info.text`. Packet loss stays a string because native declarations can include percentages. Filter states remain source declarations; this reader applies no filtering or rereferencing.

Known duplicate scalars/montage channel numbers and malformed numeric declarations fail. Supplied EEG count, labels, nominal rate, nV unit, motion enabled/count/unit are checked against the explicit layout. Caller-supplied metadata objects are reparsed from their text. Declared record count/start time/effective rate are retained metadata, **not** acceptance checks against a possibly partial file. Complete-file validation requires consuming to EOF; an early getter cannot validate unread rows.

## Exact outputs and native tools

| API | Output |
| --- | --- |
| `readNeuroelectricsEasy(input, layout, options)` / `.api.readEasy` | Finite `AsyncGenerator<NeuroelectricsBatch>` |
| `readNeuroelectricsInfo(textOrBytes)` / `.api.readInfo` | `NeuroelectricsInfo` with source text and typed optional facts |
| `getEeg()` / `.api.eeg(raw)` | `unit:'nV'`, ordered EEG columns with `Float64Array` values, original `timestampsMs`, optional nominal EEG rate |
| `getAccelerometer()` / `.api.motion(raw)` | X/Y/Z `Float64Array`, explicit unit, original timestamps, optional native motion rate; native helper returns undefined without motion |
| `getEvents()` / `.api.events(raw)` | Canonical `HealthEvent[]`, system `neuroelectrics-nic-marker`, native code and original Unix-ms clock |
| `.api.layout` | Validated immutable configuration, including optional original companion metadata |

Every common reading retains the complete `NeuroelectricsBatch` in `raw`: format, zero-based first sample, sample count, immutable layout, all ordered native columns and decoded numeric cells with source lines. Cells preserve decimal/exponent spelling; they do not preserve tab/newline/quote byte framing. Numeric arrays belong to that batch; common projections share them without another copy. Keep the source file separately if exact original bytes are required.

EEG values, including source `-1` values used for stimulation electrodes, remain unchanged. No physiological validity claim follows from them. Waveforms accept finite decimal/scientific numbers; timestamps require safe integer decimal Unix milliseconds. Markers require decimal integers in the union of signed 32/unsigned 32 ranges because published native descriptions use both conventions; they are stored without an Int32/Uint32 reinterpretation. Every nonzero sample becomes an event, including held levels, negative codes, packet-loss and stimulation markers. Unknown codes are not translated. Clock repeats/regressions are preserved, not repaired; `utc-ms` represents the recording's Unix-time claim, not an independently synchronized clock.

## Bounds, ownership and cancellation

Default batch 1,024/max 65,536; whole recording 16 MiB/max 8 GiB; rows 1 million/max 1 billion; source chunk 1 MiB/max 16 MiB; batch cells/numeric-storage budget 16 MiB/max 64 MiB. In-memory string/byte sources have an additional 64 MiB ceiling; use `AsyncIterable<Uint8Array>` for larger recordings. Metadata defaults 256 KiB/max 1 MiB. Numeric cells have a 128-character ceiling; columns follow the selected layout. Limits reject rather than truncate or drop rows. Empty/malformed files and non-ASCII EASY data fail; UTF-8 companion metadata is supported.

The shared incremental TSV reader supplies chunk/row limits, backpressure and upstream iterator return. There is no per-row worker message or per-fragment concatenation. One operation owns a common file handle at a time; iterator return releases it, disconnect aborts it, and reopening remains blocked while an old operation is still unwinding. Source openers must return a fresh stream each time and honor the supplied `AbortSignal` for pending I/O. Cancellation cannot forcibly stop arbitrary host promises. Sources that resolve after cancellation, and sources rejected before their first read, are returned exactly once. Yielded arrays are snapshots, mutable by their recipient, and never reused for later batches. The batch budget bounds numeric storage and charged cell text; it is not a precise JavaScript heap measurement.

Errors contain only codes/line positions. Use the common coordinator's cancellation/deadline options for application requests. Threading is explicit: put this definition in the existing acquisition worker, or import the same ESM subpath inside a browser module worker.

## Node/server integration

Use built-in `createReadStream` in a host-owned module, pin the recording path in that module, and pass that module to `startHealthDemoWorker` from `health-codec-node/server`:

```js
import { createReadStream } from 'node:fs';
import { neuroelectricsDevice } from 'health-codec/local/neuroelectrics';

export function createDevices() {
  return {
    board: {
      device: neuroelectricsDevice(
        { eeg: [{ label: 'C3' }, { label: 'C4' }] },
        {
          open: (_input, signal) =>
            createReadStream(selectedHostPath, {
              signal,
              highWaterMark: 65536,
            }),
        },
      ),
      setup: {},
    },
  };
}
```

The host defines `selectedHostPath`; HTTP clients do not choose filesystem paths. See [SERVER.md](../api/SERVER.md) for authenticated HTTP/socket hosting and authorization. `.api` tools stay local to the host; common typed arrays/raw metadata/events use the existing wire v1. No new server protocol or mandatory native backend is introduced.

## Sources and validation boundary

Primary references: [Neuroelectrics format overview](https://supportne.freshdesk.com/support/solutions/articles/35000294937-nic-data-formats), [vendor MATLAB format description](https://supportne.freshdesk.com/support/solutions/articles/35000320316-data-processing-with-matlab), and [vendor source repository](https://github.com/Neuroelectrics-Barcelona-SLU/ne-mcp-eeg/tree/2247448fad44ce5b7723b178cd786834d8c41696). Pinned Python readers were consulted for format/metadata facts; no vendor code, recording or dependency is redistributed. In contrast to those example loaders, this implementation uses an explicit layout, preserves all columns/markers/absolute clocks and never drops bad rows or silently converts to microvolts.

[neuroelectrics-coverage.json](../../evidence/coverage/neuroelectrics-coverage.json) records source hashes and checks. Focused tests include all four optional-column layouts, every-byte boundaries, metadata conflicts, unsafe integer lexemes, budgets, ownership, cancellation, finite replay and native common types. All 5,000 rows/13 columns of the vendor's public demo match an independent Python standard-library numeric decode. A real browser module worker and actual acquisition-worker/authenticated-HTTP proof use original synthetic data, without optional backends. These are recording/source-contract checks; physical Enobio/Starstim hardware, current firmware/NIC variations, sustained throughput and clinical use remain unvalidated. Live SDK/TCP/LSL and other file formats remain separately tracked work.

Focused verification: `npm run build` then `npm run test:neuroelectrics` from the package folder. The optional Node server test is `node --test packages/health-codec-node/tests/neuroelectrics.test.mjs` from the workspace.
