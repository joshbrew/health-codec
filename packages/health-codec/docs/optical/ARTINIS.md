# Artinis observed LSL and recordings: selected baseline 3/3

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Compact native LSL setup](#compact-native-lsl-setup)
- [Browser gateway with host-fixed setup](#browser-gateway-with-host-fixed-setup)
- [Standard SNIRF recordings](#standard-snirf-recordings)
- [Core custom opener](#core-custom-opener)
- [Data and native tools](#data-and-native-tools)
- [Optional observed publisher fence](#optional-observed-publisher-fence)
- [Source and model boundaries](#source-and-model-boundaries)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/artinis.svg" width="28" height="28" alt="Optical stream profile">

`health-codec/local/artinis` exposes the canonical `artinisDevice`, `artinisConfig`, host-pinned `artinisGatewayDevice` and thorough public types. The selected baseline 1/3 profile and selected baseline 2/3 route evidence remain in [artinis-step1-audit.json](../../evidence/audits/artinis-step1-audit.json) and [artinis-step2-audit.json](../../evidence/audits/artinis-step2-audit.json). The [final source/model/resource audit](ARTINIS-AUDIT.md) closes the selected baseline 3/3; overall Artinis remains partial/contract-gated for other routes and current vendor/model acceptance. Core/browser imports remain independent of optional Node/HDF5/native backends. Priority 7 now advances to NIRx.

## Compact native LSL setup

```js
import { artinisDevice } from 'health-codec-node/artinis';
import { createHealthApi } from 'health-codec/api';

const head = createHealthApi({
  head: artinisDevice(observedProfile, {
    native: { libraryPath, source: approvedSource, batchSamples: 128 },
  }),
}).device('head');
await head.start({});

try {
  const r = await head.getNirs();
  if (r.status === 'ok') consume(r.data.nirs, r.raw);
} finally {
  await head.disconnect();
}
```

`observedProfile` is the same explicit Artinis config used by the core route below. The Node facade fixes exact UID and `includeXml:true`, and snapshots library/source/native limits at construction. Setup is empty; client setup cannot replace the library path, participant or selector. It creates one existing isolated liblsl child on start; imports/construction do not load a library or download it. OxySoft/Brite Connect must publish the authorized stream separately. Optional publisher pins are checked exactly as in the core route. `source` is the host-approved SourceIdentity, not inferred from XML or software name.

Native options are `libraryPath`, `source`, `batchSamples` (default 128, 1..2048), `capacitySamples` (default 4096,128..65536), `timeoutMs` (default 10000,100..120000), `leaseMs` (default 10000, 1000..60000), and optional `resolveTimeoutMs` (1..30000). Library path must be absolute; source strings are nonempty, at most 256code units and contain no NUL. Shared NIRS sample/point/retained-byte and empty-pull bounds remain configurable outside `native`, as is `validateDescriptor`. Native acquisition remains bounded by its inlet ring/idle lease; common reads add no background drain. `.api.connection()` preserves typed native `read`, `readFrame`, `clockCorrection`, readiness and bounded close. Correction is clock evidence, not an implicit timestamp rewrite. Native close reports `forced` when cooperative cleanup is unconfirmed. See [optional Node bridge guide](../../../health-codec-node/README.md) and [BRIDGES.md](../api/BRIDGES.md).

## Browser gateway with host-fixed setup

```js
import { artinisGatewayDevice } from 'health-codec/local/artinis';

const head = createHealthApi({
  head: artinisGatewayDevice(observedProfile, {
    gateway: { url: approvedGatewayUrl, token, streamId: approvedStreamId },
  }),
}).device('head');
await head.start({});
// Same getNirs(), stream('nirs') and data/raw workflow;disconnect when finished.
```

Host configuration pins gateway URL/token/stream choice before start; empty setup cannot retarget it. Settings must be plain data properties; accessors/unknown fields are rejected without invoking them. Endpoint and worker URL strings are bounded to 8192code units; credentials to 8192 and stream IDs to 1024. A supplied worker URL is copied so later caller mutation cannot redirect startup. One existing module worker owns socket/decoding. The configured server must allow the browser origin and grant only intended inlet operations. The route advertises inlet `read`/`clockCorrection` tools; server grants remain authoritative. This is authenticated gateway composition, not browser UDP/liblsl or direct Artinis Bluetooth/Wi-Fi. Raw data is the default; explicit DSP can use the core factory with an existing bridge opener. Client disconnect terminates its worker; gateway/native acknowledgment and idle-lease behavior belong to the gateway host, not a promise that vendor acquisition has stopped. Keep tokens in host configuration rather than logs or source packages.

## Standard SNIRF recordings

```js
import { artinisSnirfDevice } from 'health-codec-node/artinis/snirf';

const recording = createHealthApi({
  recording: artinisSnirfDevice({
    path: approvedAbsolutePath,
    subject: '/nirs1',
    series: '/nirs1/data1',
    expected: {
      subjectId: approvedNativeSubjectId,
      metaDataTags: observedTags,
    },
    batchRows: 1024,
  }),
}).device('recording');
await recording.start({});

try {
  for await (const r of recording.stream('nirs'))
    consume(r.data.nirs, r.raw);
  // Native selected-subject access:recording.api.connection().readAux/readStim/readDataset.
} finally {
  await recording.disconnect();
}
```

This is canonical standard SNIRF1.0/1.1 reading for an explicitly host-attested export, not a proprietary `.oxy3/.oxy4` parser or a claim that every historical Artinis export conforms. OxySoft4/Brite Connect list SNIRF export separately from live LSL. `expected.subjectId` pins the exact native `SubjectID`; optional observed string tags provide additional host checks. Metadata is not authorization. Map the authenticated user to that native ID/file in the host. Multi-subject files require an exact subject path; ambiguous or mismatching identity fails and disposes the recording before waveform access. No guessed manufacturer tag or first-subject fallback is added.

The Node facade fixes absolute file path, subject/tag selection, batch/time encoding and resource limits before start. Empty setup cannot supply another path/owner/bounds. A readonly HDF5 worker/backend opens lazily when this route is started; install the optional backend only for this route. No backend install/download occurs on import or automatically in core. See [SNIRF.md](../files/SNIRF.md) for exact `maxFileBytes`, `timeoutMs`, `maxEntries`, `maxPoints`, `maxBytes`, `maxMetadataBytes`, `allowUnknownVersion`, `batchRows` and `timeEncoding` contracts. Defaults/bounds come from that single shared reader; no second file format or persistence schema exists.

`getNirs({start,count,timeEncoding})` returns one bounded block; finite streams advance until EOF with no polling/prefetch. Fresh getters explicitly replay from the requested start. The canonical block preserves matrices/strides/native numeric types, processed/raw measurement distinctions, probe/optode/wavelength metadata, original time units/encoding and extension data. `.api.connection()` exposes only the selected subject's manifest/data/aux/stim/probe/measurement/extension access, including independent auxiliary/event clocks and exact BigInt64 extension values. Arbitrary native dataset paths cannot cross the selected subject or a misleading prefix. No resampling, concentration conversion, event clock merging or recording mutation is applied. Closing releases the owned backend/worker.

For browser/custom backends, `health-codec/files/artinis` `artinisSnirfDevice({expected,open,...selection})` composes the same scoped reader with a caller's explicit owned recording opener. Both Artinis and OBELAB now reuse one internal scoped-device/file setup implementation; family facades do not duplicate the security/ownership logic.

For HTTP or other application servers, register the Node factory in a host `createDevices` module with `setup:{}` and the approved file/native settings. The existing threaded server performs authenticated request/response handling and retains typed arrays through its canonical wire codec. Register only approved native commands; this convenience route registers none. Remote setup cannot replace host options. The supplied `artinis-snirf-server-fixture.mjs` demonstrates the pattern with a synthetic file; it is a test fixture, not a production access policy.

## Core custom opener

```js
import { artinisDevice } from 'health-codec/local/artinis';
import { createHealthApi } from 'health-codec/api';

// Host selects an authorized source and captures its actual native descriptor.
const head = createHealthApi({
  head: artinisDevice(
    {
      uid: observed.metadata.uid,
      channels: [
        { key: actualKey, unit: actualUnit, quantity: 'oxyHemoglobin' },
      ],
      publisher: {
        software: 'OxySoft',
        version: installedVersion,
        descriptor: observed,
      },
    },
    { connect: (setup, signal) => openOwnedLslConnection(setup, signal) },
  ),
}).device('head');
await head.start(approvedSetup);

try {
  const r = await head.getNirs();
  if (r.status === 'ok') consume(r.data.nirs, r.raw);
} finally {
  await head.disconnect();
}
```

`openOwnedLslConnection` is the host's existing owned bridge/native/gateway connection, not a new health-codec opener. Use [NIRS](NIRS.md), [bridges](../api/BRIDGES.md) and the existing optional Node LSL/session or browser worker gateway. Native liblsl/vendor acquisition stays on that host; this module imports no native library or backend. It does not implement browser UDP LSL, direct Bluetooth/Wi-Fi, or start/change OxySoft or Brite Connect. Keep host-approved participant/device/native options pinned in your opener; this profile's publisher metadata is not participant authorization.

## Data and native tools

`getNirs()` and `stream('nirs')` use the existing data/raw structure. Data is `NirsReading`:selected channels with explicit `nirs` quantity/unit/source/detector/wavelength declarations and the checked config/descriptor. Raw is the **complete** original `BridgeBatch`, including unselected/status/auxiliary channels, original timestamps/native clock ID, precision, native buffer/capacity/unknown loss counts and processing metadata. Native XML remains opaque, unchanged evidence in the descriptor. No default optical channel order, physical geometry, wavelength, concentration/saturation conversion or native quality threshold is inferred.

Zero, NaN, Infinity, negative values and signed 64-bit integers remain native values. A zero is not automatically missing or valid. Oxy-/deoxy-/total hemoglobin, intensity, optical density and saturation remain distinct quantities; raw optical signals are not guessed from derived traces. No waveform copies or per-frame workers are added. `.api.connection()` retains the concrete caller's full typed native connection methods; `.api.stats()` retains common pull counters. Native and common readers share the existing ownership model; do not independently drain an inlet while consuming its common stream.

## Optional observed publisher fence

Without `publisher`, the factory retains the existing explicit UID/channel/unit route; it does **not** claim full publisher pins. `artinisConfig` snapshots your declared config and, when supplied, the canonical fields of the actual observed descriptor. `publisher.software` is `OxySoft` or `Brite Connect`; `version` is a nonempty host declaration, not firmware/software attestation from the radio. Obtain both from authorized acquisition setup, not a guessed stream name.

An observed snapshot pins descriptor ID, name, native clock ID, nominal rate, UID, source ID, type, format, library version, XML and **every** channel's key/unit/optional label, in order. A mismatch closes the owned session before any waveform read. Labels remain literal strings; they are never parsed into Rx/Tx, optodes, Hb quantities or wavelengths. Custom `validateDescriptor` can impose additional host policy after these pins; it cannot bypass them. The optional hook is awaited inside the shared owned setup and sees an immutable bounded descriptor; failure closes the session. That hook is snapshotted at construction.

The publisher is bounded to 4096 channels and 131072aggregate text code units, including XML (also bounded individually). Lists/text are checked before copying. Shared NIRS config/descriptor and per-batch sample/point/retained-buffer limits still apply; see [NIRS.md](NIRS.md). The pin is setup metadata, not an unbounded history. No waveform read occurs during descriptor validation and no idle prefetch occurs. Native sample arrays and timestamps are reused without narrowing or resampling.

Present batch labels are checked against the setup descriptor in the shared NIRS route, alongside existing source/key/unit/format/rate/clock/order checks. Batch labels may be absent; absence does not prove the publisher's UI/processing state is unchanged. A vendor can change signal processing without publishing a new XML/label/UID; this code cannot detect such an unannounced change. Lock the acquisition mapping/pipeline for a session, re-observe and reconnect after changes, and document graph/filter/scale/offset/calibration provenance with the host measurement. No automatic signal repair or label heuristic is a substitute for that workflow.

## Source and model boundaries

The manufacturer's [OxySoft](https://artinis.com/oxysoft) and [Brite Connect](https://artinis.com/brite-connect) pages establish live LSL and separate standard SNIRF export routes. They do not specify one universal stream layout or a direct radio SDK. [OxySoft analysis guidance](https://artinis.com/blogpost-all/2021/fnirs-analysis-toolbox-oxysoft) places its version-specific manual with the shipped acquisition software. Exact graph/mapping/version contracts must be checked against the actual installation.

A pinned [PHOEBE parser by its original author](https://github.com/lpollonini/phoebe/blob/f3baf397486c0cb6d5f89bc8f14420c5f5cc4868/subfunctions/parse_fnirs_channels_oxysoft.m) was inspected as a context-specific historical consumer, not copied, executed or packaged. Its Rx/Tx and Hb label assumptions do not establish universal vendor metadata. No parser that guesses physical meaning from those strings is added. Vendor-authored historical oxysoft2matlab material was identified for the recording audit; no proprietary parser or conversion pipeline is implemented from it in this increment.

Brite-family brain devices and OxyMon/PortaMon/PortaLite/OctaMon acquisition routes are distinct hardware/software contexts. A convenience factory or manufacturer compatibility page does not attest every model, firmware, measurement geometry, auxiliary/event channel or medical use. Proprietary recording/native control contracts remain explicit follow-ups; the selected source/model/resource review is complete; physical acceptance stays priority 1, last. No acquisition app, firmware, account or vendor source was run or redistributed.

The original10Artinis profile+28NIRS/OBELAB checks remain in step 1. Step 2's34 route/regression checks are supplemented by 5final boundary/resource checks, including 16384structural frames without added array copies or idle reads. The final actual-browser proof connects real module workers through the authenticated gateway to installed liblsl 1.17.7, retaining exact raw values/timestamps/XML and acknowledging native close. Earlier HDF5/device/server worker and authenticated HTTP proofs preserve source hashes and scoped native data. Offline core+Node installs omit optional backends and prove inert native/file facades plus core live/recording functionality. These are original synthetic fixtures, not vendor recordings, current firmware/hardware acceptance, physical latency or total-process-RAM measurements.
