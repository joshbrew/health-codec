# TMSi SAGA / APEX

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../TMSI.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**SAGA/APEX LSL, supplied SampleData, raw C acquisition/controls/cards**

Actual liblsl, synthetic C descriptors and worker proofs. SDK/platform, physical models, stored layouts and device acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

<details>
<summary>Show all 7 factory imports</summary>

~~~js
import { tmsiLslDevice } from "health-codec/local/tmsi"
import { tmsiDevice } from "health-codec-node/tmsi"
import { tmsiSdkSourceDevice } from "health-codec/local/tmsi/sdk"
import { tmsiSagaSourceDevice } from "health-codec/local/tmsi/saga"
import { tmsiSagaDevice } from "health-codec-node/tmsi/saga"
import { tmsiApexSourceDevice } from "health-codec/local/tmsi/apex"
import { tmsiApexDevice } from "health-codec-node/tmsi/apex"
~~~

</details>

<!-- end overview -->

Owned TMSi Python5.3 LSL publisher profile. [integration.json](integration.json) records protocol/source pointers; [../../../TMSI.md](../../../TMSI.md) documents source pins, exact typed I/O and remaining direct-device/physical gates.

- `metadata.ts`: immutable explicit physiology mapping and bounded native XML/profile validation.
- `types.ts`: full native channel/status/counter/synchronization metadata and concrete signal outputs.
- `device.ts`: common typed pull getters/streams and canonical `.api.connection()`.
- Native registration: `health-codec-node/src/integrations/tmsi/device.mjs`, using the existing isolated LSL backend.
- Shared float32 source/ownership/buffer checks: `src/bridges/lsl-profile.ts`; one implementation also serves DSI.

This folder does not contain or install the vendor SDK, publisher, driver or liblsl. Direct amplifier controls, impedance/status interpretation and file formats remain separate contracts.

[SAGA direct C guide](../../../TMSI-SAGA.md): [raw types](saga/types.ts),[packed declaration types](saga/abi-types.ts),[declaration table](saga/abi-schema.ts),[word-exact snapshots](saga/snapshot.ts) and [common source factory](saga/device.ts) at `health-codec/local/tmsi/saga`. Optional `health-codec-node/tmsi/saga` owns its independent stdlib-Python child and explicit hash-pinned C library. SAGA/APEX acquisition and explicit management/card access are implemented;the [final audit](../../../TMSI-AUDIT.md) completes3/3 selected steps. Physical acceptance remains priority1,last.

[SDK SampleData guide](../../../TMSI-SDK.md): independent [types](sdk/types.ts),[checked snapshots](sdk/snapshot.ts) and [common source factory](sdk/device.ts) at `health-codec/local/tmsi/sdk`. This separate source contract preserves converted Float64 precision,all emitted rows and channel rates,plus SAGA scalar/APEX complex impedance. This is the host-provided SampleData stage;the separate raw C acquisition/controls/card routes and [final audit](../../../TMSI-AUDIT.md) complete3/3 selected steps without altering the LSL profile.

APEX raw C acquisition is now implemented alongside SAGA. See [TMSI-APEX.md](../../../TMSI-APEX.md) for full raw/typed API,USB/Bluetooth selection and acceptance limits.

<!-- generated driver guide -->

## TMSi SAGA / APEX through LSL

The [SAGA](../../../TMSI-SAGA.md) and [APEX](../../../TMSI-APEX.md) direct C routes supply
isolated native acquisition and read-only diagnostics separately from this LSL
publisher profile. The selected public SDK baseline is complete,3/3 steps;
see the [final audit](../../../TMSI-AUDIT.md) for exact coverage and physical gates.

The separate [SDK SampleData route](../../../TMSI-SDK.md) adds owned Float64 data,
complete channel-rate metadata and scalar/complex impedance from an explicit
host provider. Direct C acquisition,explicit controls and native card access
are also implemented. This guide describes the LSL route.

The independent `health-codec/local/tmsi` profile reads the published TMSi Python Interface **5.3.0.0 LSL writer schema**. `health-codec-node/tmsi` adds a small registration for the existing isolated liblsl inlet. It installs or starts neither the TMSi SDK nor its acquisition application. The core adapter, browser worker and HTTP client need no optional backend; selecting the native inlet requires the host's existing liblsl and optional Koffi installation.

This is a checked publisher route, not a direct amplifier driver or blanket model acceptance. The publisher does not advertise its SDK version or distinguish live acquisition from APEX stored-file replay; matching the schema cannot establish either fact.

## Minimal native workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { tmsiDevice } from 'health-codec-node/tmsi';

const board = createHealthApi({
  board: tmsiDevice(
    {
      uid: observedUid,
      sourceId: 'tmsi-123456',
      eeg: [{ key: 'channel:0', label: 'C3', unit: 'uV' }],
      emg: [{ key: 'channel:1', label: 'BIP1', unit: 'uV' }],
    },
    {
      libraryPath: explicitLiblslPath,
      source: {
        targetUserId: authorizedUserId,
        connectionId: 'session-1',
        deviceId: 'selected-amplifier',
        transport: 'lsl',
      },
      batchSamples: 128,
    },
  ),
}).device('board');
await board.start({});
const eeg = await board.getEeg();
if (eeg.status === 'ok') consume(eeg.data.eeg, eeg.raw);
await board.disconnect();
```

Use the **observed** exact UID, source ID, row keys, labels and units for the publisher you selected. The values above illustrate the original synthetic test profile, not a default SAGA/APEX montage. Source ID is `tmsi-` plus the advertised serial-number string; it is a publisher claim, not an authenticated device or wearer identity. Application ownership comes from the trusted host registration and server authorization.

Find observed descriptors with the existing explicit `resolveLslStreams` workflow in [BRIDGES.md](../../../BRIDGES.md). Metadata is fully fetched and verified at setup. The native wrapper pins the exact UID, enables full XML and rejects receiver DSP; setup/request bodies do not override these choices or the host's source/runtime. SDK/vendor applications and platform drivers stay externally managed. Disconnect closes the owned inlet only; it does not stop the amplifier or publisher.

## Familiar getters and precise hints

`eeg`, `emg`, `ecg` and `eog` are optional ordered row assignments; supply at least one. Only supplied mappings appear in the concrete handle's getters and streams. `.api.connection()` preserves the exact host/native connection type, including its native clock-correction and diagnostic methods. There is no `.specific` alias.

```ts
// For a host-owned inlet or gateway, including browser workers:
import { tmsiLslDevice } from 'health-codec/local/tmsi';

const definition = tmsiLslDevice(
  {
    uid: observedUid,
    sourceId: observedSourceId,
    emg: [{ key: 'channel:0', label: 'UNI1', unit: observedUnit }],
  },
  { connect: (input, signal) => openSelectedHostInlet(input, signal) },
);
```

The publisher labels UNI rows other than CREF as `EEG`, even for EMG workflows. Bipolar/auxiliary/reference rows get `-`; native STATUS and COUNTER rows get their respective types. Therefore the adapter does not infer physiology from advertised type or electrode name. A host explicitly assigns the intended electrical rows to the appropriate common metric. Rows cannot be assigned to competing metrics; STATUS/COUNTER cannot become physiological signals. CREF stays an ordinary native row unless explicitly selected; no subtraction or rereferencing is applied.

All getters use the same demand-driven, exclusive inlet cursor. `getEeg()` followed by `getEmg()` consumes successive batches. Use `result.raw.batch` and `result.raw.tmsi.channels` when several signals must cover the exact same interval. No extra per-metric queue, background drain, polling service, implicit reconnection or sample duplication is added. Native empty reads use the existing bounded idle backoff; processing pauses while the consumer holds a yielded frame.

## Expected I/O

| Surface | Concrete output |
| --- | --- |
| `readTmsiMetadata(descriptor, config)` | Immutable `TmsiMetadata`: checked full LSL descriptor/XML, ordered indexed channel types/labels/units, synchronization declarations and source-clock/acquisition limitations |
| `validateTmsiConfig(config)` | Immutable copied source and physiological row map; no arbitrary host object retention |
| `getEeg()` / `getEmg()` / `getEcg()` / `getEog()` | Common `data.<metric>:TmsiSignal<'metric'>` with exact metric tag, source, sequence, stream/rate/clock, original `Float64Array` timestamps and selected `Float32Array` channel values plus native metadata |
| `raw:TmsiReading` | Complete owned `BridgeBatch` plus `tmsi:TmsiMetadata`; all unmapped rows and queue evidence remain accessible |
| `.api.connection()` | Exact active host/native session, not an untyped generic SDK object |
| `.api.stats()` / `.api.lastCloseResult` | Existing common pull counters and original native close result |

Channel units and values are preserved exactly as published, including mixed units. Waveform NaN/infinity values are not removed or repaired. No ADC scaling, filtering, referencing or conversion to volts is performed. The stream's nominal rate applies to its aligned rows; the LSL writer does not advertise independent channel dividers/rates. Repeated or upsampled native rows are not deduplicated or resampled here.

STATUS and COUNTER are **float32**, just like signal rows. Counters above the exact-integer range can already have lost precision upstream. The adapter preserves that representation and does not reconstruct missing counter bits, infer packet loss, decode status flags or invent `getEvents()`. Native row/firmware-specific trigger semantics remain separate work. Source `droppedSamples:null` means unknown, not zero loss; a pre-pull `atCapacity` flag need not equal the post-pull buffered count.

## Clock contract

The pinned writer calls `push_chunk(signals, local_clock())`. Its supplied time is for the last sample in a chunk; liblsl reconstructs preceding sample timestamps at the stream's nominal rate. These are publisher-host LSL seconds, not UTC or verified amplifier capture times. Existing source clocks, including repeats/regressions, remain unchanged.

The publisher also writes `synchronization/offset_mean` from its `lsl_offset` setting (default 0.0335 seconds) and `offset_std=0.0008`. The adapter retains those claims and verifies the pinned jitter field; it does **not** subtract the mean, apply pyxdf jitter correction or treat it as a measured uncertainty for this recording. Native `.api.connection().clockCorrection()` is separate inlet clock evidence and is not applied automatically. A new source UID must be explicitly selected after a publisher restart.

## Bounds and shared lifecycle

Core profile: maximum 256 total source rows, default 4,096/max 65,536 samples per pull, default 262,144/max 1,048,576 aggregate values, and default 8MiB/max 64MiB retained-input/owned-output byte ceilings checked separately. Full XML is at most 32,768 characters/65,536 UTF-8 bytes at the core boundary; the existing native inlet has a stricter 32KiB UTF-8 ceiling. It also limits `batchSamples × totalChannels` to 65,536 values. Keep the native batch size within both constraints; `batchSamples:128` fits the 256-row ceiling.

The metadata parser rejects duplicate known scalars, shifted/duplicate/missing indexed channel fields, namespaces, DTD/entities, nested scalar tricks and mismatched UID/source/rate/unit/count declarations. Unknown XML extensions remain in the original XML without executing or interpreting them. Bounds fail visibly; no rows are dropped to fit. Each data pull checks host ownership, full row layout, float32 dtype, source rate/clock, finite timestamps, increasing host sequence and queue evidence before one owned copy. Signal projections share the owned arrays rather than copying a second time.

TMSi and DSI use one internal [LSL profile batch/ownership implementation](../../../src/bridges/lsl-profile.ts), with a single connection-claim registry across the compiled public entries. Borrowing or reopening a previously used inlet fails before it can close another handle's source. The existing common pull lifecycle handles exclusive reads, abort, failed readiness, late startup and bounded native cleanup. There is no new FFI binding or native thread pool. Host-supplied pending I/O must honor its AbortSignal; arbitrary host promises cannot be forcibly cancelled.

## Workers and servers

Place `tmsiDevice(...)` in a host-owned `createDevices()` module and use the existing `startHealthDemoWorker` HTTP/socket server described in [SERVER.md](../../../SERVER.md). Supply trusted UID/source/runtime options in that module; clients receive only the authorized common methods. The existing acquisition worker and isolated native process keep blocking SDK/FFI work outside the request/UI thread. Raw arrays, metadata and clocks travel through the existing wire v1 without a new transport schema.

The browser core can validate/project batches from a selected host gateway in its existing module worker. That does not provide browser-native liblsl or direct browser USB/Bluetooth support for a TMSi amplifier. Only the selected native Node route loads optional Koffi/liblsl. No Python, driver, TMSi SDK, publisher executable or native library is downloaded or bundled.

## Sources, checks and remaining work

Primary source: TMSi Python Interface release 5.3.0.0, commit[`a681b36e4ba7eb8c64a78453f740fad654dc1627`](https://gitlab.com/tmsi/tmsi-python-interface/-/tree/a681b36e4ba7eb8c64a78453f740fad654dc1627), specifically `TMSiFileFormats/file_formats/lsl_stream_writer.py` and `TMSiSDK/device/tmsi_channel.py`. Vendor context: [Python interface](https://www.tmsi.artinis.com/tmsi-python-library), [SAGA examples](https://artinis-medical-systems-b-v.github.io/TMSi-Documentation-Python-Interface/getting_started/examples_saga.html), [APEX examples](https://artinis-medical-systems-b-v.github.io/TMSi-Documentation-Python-Interface/getting_started/examples_apex.html). Source hashes and exact implementation boundaries are recorded in [tmsi-coverage.json](../../../tmsi-coverage.json). Vendor code/assets are not redistributed.

Validation includes 17 TMSi-focused checks plus 19 DSI regressions, strict core/native consumers, original synthetic source data, actual liblsl chunk-end timestamp reconstruction, real browser module workers and acquisition-worker/authenticated HTTP. Physical SAGA/APEX and actual current vendor publisher/firmware/platform acceptance remain pending. Direct SDK controls, impedance, channel-divider/filter/configuration logs, SD workflows, precise native status/trigger interpretation and Poly5/XDF export readers are separate routes; the LSL profile does not claim them. Sustained throughput and end-to-end timing also need physical acceptance.

Run the focused core tests with `npm run test:tmsi` after building the core package. Native/server checks: `node --test packages/health-codec-node/tests/tmsi.test.mjs packages/health-codec-node/tests/tmsi.native.integration.mjs`; the native test requires an explicitly installed liblsl and optional Koffi backend.

## Current direct implementation progress

TMSi is complete,3/3 selected implementation steps. The SampleData source,
SAGA/APEX raw acquisition,explicit management/card access and
[final cross-model audit](../../../TMSI-AUDIT.md) are implemented.

- [SAGA acquisition](../../../TMSI-SAGA.md) and [APEX acquisition](../../../TMSI-APEX.md) preserve raw C data separately from converted Python SampleData.
- [SAGA management](../../../TMSI-SAGA-MANAGEMENT.md) exposes explicit idle controls and stored downloads requiring a trusted saved layout.
- [APEX management](../../../TMSI-APEX-MANAGEMENT.md) exposes explicit pairing/idle controls,driver-global events and downloads using native stored metadata.

Native hosts require Python3.11+ and an explicitly supplied trusted library.
Browser/source codecs require no Python or native backend. Actual installed
binary/driver/firmware/device/transport acceptance stays priority1,last.
