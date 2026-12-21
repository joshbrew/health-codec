# NIRx: selected baseline 3/3

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Compact native and browser setup](#compact-native-and-browser-setup)
- [Custom opener](#custom-opener)
- [Standard SNIRF recordings](#standard-snirf-recordings)
- [Data and native API](#data-and-native-api)
- [Observed publisher pins and version scope](#observed-publisher-pins-and-version-scope)
- [Native files,accessory data and source limits](#native-filesaccessory-data-and-source-limits)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/nirx.svg" width="28" height="28" alt="Optical observed-stream profile">

`health-codec/local/nirx` exposes `nirxDevice`, `nirxGatewayDevice`, `nirxConfig` and NIRx-specific publisher/config types. The NIRS aggregate re-exports the same observed profile. The selected baseline is complete; overall scope remains partial/contract-gated. [Final model/source/resource/access audit](NIRX-AUDIT.md), [route evidence](../../evidence/audits/nirx-step2-audit.json), [historical selected baseline 1/3 evidence](../../evidence/audits/nirx-step1-audit.json). Native file and direct-control gaps remain explicit, including public older-version material awaiting implementation.

## Compact native and browser setup

On a trusted Node host, capture the actual authorized publisher descriptor first using the existing [LSL tools](NIRS.md). Its UID, XML, channel declarations and source identity are independent inputs. The examples' `observed`, `actualOpticalKey`, `actualUnit`, `installedVersion`, `libraryPath` and `authorizedSource` come from that host, never from an arbitrary remote caller.

```js
import { nirxDevice } from 'health-codec-node/nirx';
import { createHealthApi } from 'health-codec/api';

const config = {
  uid: observed.metadata.uid,
  channels: [
    { key: actualOpticalKey, unit: actualUnit, quantity: 'intensity' },
  ],
  publisher: {
    software: 'Aurora',
    version: installedVersion,
    descriptor: observed,
  },
};
const head = createHealthApi({
  head: nirxDevice(config, {
    native: { libraryPath, source: authorizedSource },
  }),
}).device('head');
await head.start({});

try {
  const r = await head.getNirs();
  if (r.status === 'ok') consume(r.data.nirs, r.raw);
  recordClockEvidence(await head.api.connection().clockCorrection());
} finally {
  await head.disconnect();
}
```

The trusted host fixes the absolute library path, all four source identity fields, exact UID and bounds before startup. Empty `start({})` cannot replace them. One existing isolated native inlet starts lazily; import/construction loads no library or child process. Full `readFrame`, `clockCorrection`, `read` and `close` hints remain on `.api.connection()`. Clock correction remains evidence; source timestamps stay unchanged. Defaults:128 samples/batch, 4096 samples/capacity, 10000 ms request timeout and 10000 ms renewable native lease. Batch size is bounded to 1..2048, capacity to 128..65536, timeout to 100..120000 ms, lease to 1000..60000 ms and optional resolve timeout to 1..30000 ms. [Bridge ownership/cleanup](../api/BRIDGES.md) explains native leases; `lastCloseResult` distinguishes acknowledged and forced cleanup.

For a browser, register an authorized stream on the optional Node [gateway](../../../health-codec-node/README.md) and issue its endpoint/token/stream ID through your application's authorized channel:

```js
import { nirxGatewayDevice } from 'health-codec/local/nirx';
import { createHealthApi } from 'health-codec/api';

const head = createHealthApi({
  head: nirxGatewayDevice(config, { gateway: approvedGateway }),
}).device('head');
await head.start({});

try {
  consume(await head.getNirs());
} finally {
  await head.disconnect();
}
```

Gateway pins are copied as data properties, with accessors/unknown fields rejected before any worker starts. Endpoint/token text is bounded to 8192 code units, stream ID to 1024, worker URL to 8192 and request timeout to 1..120000 ms. Use `wss:` for a deployed secure endpoint. The client adds one existing module worker, no implicit DSP or native backend. Disconnect terminates that owned worker and fences late readiness. The server separately owns native cleanup and lease expiry; closing the client worker alone does not assert acknowledged server cleanup. Grant only `read`/`clockCorrection` for an inlet, bind allowed origins and enforce participant/device authorization at registration. Type hints advertise inlet methods; server operation grants remain authoritative.

Artinis and NIRx share one pinned native opener and one browser gateway helper. Public factories keep their own publisher/software types. No second transport, waveform conversion or sample history is introduced.

## Custom opener

For another trusted bridge, the generic factory keeps the concrete opener's native method hints:

```js
import { nirxDevice } from 'health-codec/local/nirx';
import { createHealthApi } from 'health-codec/api';

const head = createHealthApi({
  head: nirxDevice(
    {
      uid: observed.metadata.uid,
      channels: [
        { key: actualOpticalKey, unit: actualUnit, quantity: 'intensity' },
      ],
      publisher: {
        software: 'Aurora',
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

`openOwnedLslConnection` is your trusted host's existing native/gateway/bridge opener, not an exported function. [NIRS](NIRS.md) and [bridges](../api/BRIDGES.md) document the lower-level tools. Custom openers remain responsible for authorization, cancellation and resource lifetime.

## Standard SNIRF recordings

```js
import { nirxSnirfDevice } from 'health-codec-node/nirx/snirf';
import { createHealthApi } from 'health-codec/api';

const recording = createHealthApi({
  head: nirxSnirfDevice({
    path: approvedAbsolutePath,
    subject: '/nirs1',
    series: '/nirs1/data1',
    expected: {
      subjectId: nativeSubjectID,
      metaDataTags: observedRequiredTags,
    },
    batchRows: 256,
  }),
}).device('head');
await recording.start({});

try {
  const r = await recording.getNirs({ start: 0, count: 64 });
  if (r.status === 'ok') consume(r.raw.samples, r.raw.time, r.raw.probe);
  consume(
    await recording.api
      .connection()
      .readAux('/nirs1', '/nirs1/aux1', { count: 64 }),
  );
} finally {
  await recording.disconnect();
}
```

The trusted host supplies the absolute path and exact native SubjectID plus optional required tags. Subject ID is checked against file metadata, not inferred from the filename or treated as an authenticated application user ID. The host authorizes that relationship separately. Startup cannot replace path, subject, identity or bounds. A mismatch closes the opened reader before exposing it. Native access exposes only the selected subject; paths into other subjects, traversal and lookalike prefixes reject before dataset I/O. Missing auxiliary/event blocks remain missing.

`getNirs()` returns the canonical SNIRF batch, with the same object in `data.nirs` and `raw`. It preserves native matrix types, original time encoding/units, measurement metadata, probe geometry/wavelengths, auxiliary timing offsets, stimulus labels and scoped extensions (including exact BigInt datasets). Processed measurements retain `dataType`, `dataTypeLabel` and `dataUnit`; no wavelength is fabricated for them. `stream('nirs')` stops at EOF. Explicit `start`/`count` selects a range independently of the iterator cursor.

The Node facade uses the existing optional readonly HDF5 worker, imported only on open. Configure `maxFileBytes`, `maxEntries`, `maxPoints`, `maxBytes`, `maxMetadataBytes` and deadlines for your workload; [SNIRF](../files/SNIRF.md) documents defaults, hard bounds and time encodings. Closing releases the owned worker. For a caller-supplied browser/other backend, `health-codec/files/nirx` exports `nirxSnirfDevice({ expected, open, ... })`; its opener returns a canonical `SnirfRecording` and receives startup input plus abort signal. Artinis, OBELAB and NIRx share one scoped reader/file setup and one recording format.

To serve a recording, register this definition with host-fixed `setup: {}` using [the demo HTTP/socket server](../../../health-codec-node/README.md). Common `getNirs` handles work remotely with the same typed-array wire format. Native methods are not exposed as arbitrary remote commands; register only explicitly authorized commands when needed. Credentials belong in the host/application, not in this package.

## Data and native API

The compact native facade requires an own data-property UID; getter-backed or inherited UID pins reject before any library loads. Gateway URLs and stream IDs reject control characters before URL normalization. A common getter fault returns the typed `source-error` result and closes the failed owned inlet; inspect `status` before using data. Unavailable/closed native inlet access throws rather than exposing a stale connection.

`getNirs()` / `stream('nirs')` use the existing authoritative data/raw model. Data selects only explicitly declared channel keys/quantities/units and adds the immutable config/descriptor. Raw is the **complete original BridgeBatch**, including unselected auxiliary/physiology/status/marker rows, original numeric types, timestamps/native clock ID, native capacity/unknown dropped counts and processing evidence. Source/participant identity is checked by the shared NIRS owner. Publisher metadata does not itself authorize a participant; pin that relationship in the host opener/server.

Both native and selected numeric arrays retain their original precision and identity. Signed 64 values are not narrowed to Number. Zero, NaN, Infinity, negative values and native status codes are preserved; an at-capacity flag does not become an exact loss count. `.api.connection()` retains the concrete typed native methods supplied by the opener, including clock-correction evidence where available. Correction never overwrites timestamps. Use one consumer per owned inlet and disconnect when finished; returning a common iterator leaves the session alive under its native lease.

Quantities remain distinct:intensity, optical density, oxy-/deoxy-/total hemoglobin, saturation, auxiliary and unknown. All source/detector IDs, wavelengths, quality links, probe coordinates and units are explicit host declarations; none is inferred from channel order, labels, device name or a filename. Irregular nominal rate 0 and nonuniform timestamps are supported without inventing cadence. No per-frame workers, array conversion, filtering, resampling, gap filling, clinical interpretation or sample history is added by the profile.

## Observed publisher pins and version scope

`publisher` is optional. Without it, the existing exact UID/channel/unit checks apply and no full publisher-fence claim is made. With it, software is exactly `NIRStar` or `Aurora`, version is a nonempty host declaration, and descriptor fields are an independent deeply readonly snapshot. No default stream name, firmware handshake or cross-family software alias exists.

At owned setup the profile compares descriptor ID, name, clock, nominal rate, UID, source ID, type, format, library version, opaque XML and **all** native channel keys/units/optional labels/order, including unselected rows. Mismatch closes before waveform reads. Additional `validateDescriptor` policy is awaited after these checks; it cannot bypass them. Present batch labels and native source/key/unit/format/rate/clock/order remain checked by the shared NIRS reader. An unannounced processing change with unchanged metadata cannot be detected:lock the acquisition configuration for a session and re-observe/reconnect after changes.

Publisher lists are bounded to 4096 channels and 131072aggregate text code units, including XML, before copying. The shared config/descriptor and per-batch sample/point/retained-buffer limits also apply. This describes owned metadata/control flow, not total process RAM or a physical throughput guarantee. Snapshot validation occurs at setup; there is no repeated XML parsing or publisher-name matching on each frame. Artinis and NIRx now share one internal observed-publisher implementation with family-owned software declarations and public types; no duplicated vendor parser or backend is introduced.

## Native files,accessory data and source limits

The manufacturer's [file-format page](https://nirx.net/file-formats) separates native folder data,.nirs and standard SNIRF from live LSL, and points to software-specific manuals for exact native/live layouts. The [software page](https://nirx.net/software) establishes distinct Aurora/NIRStar acquisition contexts. The [support site](https://support.nirx.de/) returned a sign-in page during this audit. No login or private manual was accessed. This profile therefore uses explicitly observed metadata rather than a claimed universal vendor stream schema.

The [WINGS1](https://nirx.net/nirxwings1) and [WINGS2](https://nirx.net/wings) product pages describe peripheral-physiology acquisition with Aurora. This implementation retains every native row even when only optical channels are selected. It does not turn an accessory label into PPG, EDA, ExG, temperature or respiration units/rates/status, or promise a device-specific generic getter without the corresponding exact contract. Select a justified auxiliary declaration or use raw/native access for those rows. No separate clock is silently merged.

A pinned [MNE original reader](https://github.com/mne-tools/mne-python/blob/a91b108a3f2f18327cc952f5ca24bf1abd7868f1/mne/io/nirx/nirx.py) was inspected for native-format/version/saturation context, not copied, executed, installed or packaged. Its documented version scope and distinction between saturation-marked wavelength data and unmodified companion files are not a universal live-stream specification. No default substitution, annotation generation or missing-value repair is adopted. Amplifier saturation/status is distinct from physiological tissue saturation. Future native-file access must preserve the actual selected file, version, original values and saturation provenance explicitly.

No `.hdr/.wlX/.evt/.probeInfo.mat/.nirs` parser, direct USB/Wi-Fi command or NIRx control SDK is implemented. The standard SNIRF route does not attest a current vendor recording/model or replace a versioned native format contract. Physical/current vendor acceptance remains priority 1, last.

Step 2 adds 13 focused NIRx checks and reruns20 Artinis route/resource regressions, with strict core/Node type hints. Both families pass actual browser-to-native liblsl gateway proofs, preserving raw typed values, XML, NaN/Infinity and source timestamps with zero setup/idle waveform reads and acknowledged native close. Readonly synthetic HDF5 tests include ownership, auxiliary/events/extensions, EOF, processed units and authenticated worker HTTP; the fixture file hash is unchanged. Offline core+Node checks use no optional backend, development dependency or workspace link. Historical step 1 structural/browser evidence remains in its audit. These are synthetic protocol and packaging checks, not vendor recordings or hardware acceptance.
