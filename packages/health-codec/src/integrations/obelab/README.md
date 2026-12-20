# OBELAB NIRSIT optical sources,recordings and numeric task markers

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [Guide](../../../docs/optical/OBELAB.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Observed NIRSIT LSL, Lite reference and scoped standard SNIRF**

Typed common/gateway and selected file baseline checked. Proprietary DB/MAT/CSV formats, current vendor and physical acceptance gated.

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

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/optical/OBELAB.md) for the accepted values. Pass the [connection or input settings](../../../docs/optical/OBELAB.md) as `setup`.

`config` uses `NirsitConfig { model, channels, uid }`. `options` uses `NirsDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirsitDevice } from 'health-codec/local/obelab';

const sensor = nirsitDevice(config, options);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `nirsitDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

### Other ways to connect or read

<details>
<summary>nirsitGatewayDevice · health-codec/local/obelab</summary>

Supply `config` when creating the driver. See the [driver guide](../../../docs/optical/OBELAB.md) for the accepted values. Include `url`, `token`, `streamId` in `setup` (`BrowserGatewaySetup`).

`config` uses `NirsitConfig { model, channels, uid }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirsitGatewayDevice } from 'health-codec/local/obelab';

const sensor = nirsitGatewayDevice(config);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `nirsitGatewayDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `readWithRaw`, `clockCorrection`, `clock`, `hasConsumers`, `push`, `insertMarker`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

</details>

<details>
<summary>nirsitDevice · health-codec-node/obelab</summary>

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Supply `config` when creating the driver. See the [driver guide](../../../docs/optical/OBELAB.md) for the accepted values. Include `source`, `libraryPath` in `setup` (`NirsSetup`).

`config` uses `NirsitConfig { model, channels, uid }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirsitDevice } from 'health-codec-node/obelab';

const sensor = nirsitDevice(config);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `nirsitDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

</details>

<details>
<summary>nirsitSnirfDevice · health-codec/files/obelab</summary>

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `options` when creating the driver. See the [driver guide](../../../docs/optical/OBELAB.md) for the accepted values. Pass the [connection or input settings](../../../docs/optical/OBELAB.md) as `setup`.

`options` uses `NirsitSnirfOptions { expected }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirsitSnirfDevice } from 'health-codec/files/obelab';

const sensor = nirsitSnirfDevice(options);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `nirsitSnirfDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

</details>

<details>
<summary>nirsitSnirfDevice · health-codec-node/obelab/snirf</summary>

**Node host** · `health-codec-node` requires h5wasm@0.10.3 and the selected SNIRF file.

Supply `options` when creating the driver. See the [driver guide](../../../docs/optical/OBELAB.md) for the accepted values.

`options` uses `NirsitSnirfFileOptions { path, expected }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirsitSnirfDevice } from 'health-codec-node/obelab/snirf';

const sensor = nirsitSnirfDevice(options);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', {});

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `nirsitSnirfDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

</details>

<!-- end overview -->

<img src="../../../assets/icons/obelab.svg" width="24" height="24" alt="Optical source integration">

Route pointers: [integration.json](integration.json). Guide: [../../../OBELAB.md](../../../docs/optical/OBELAB.md).

This folder owns the observed LSL/common profile and the selected 2022 Lite Adult/Kids channel reference. `topology.ts` is the single reference table; `lsl.ts` adds explicit provenance/mapping through the shared NIRS owner. `gateway.ts` reuses the existing browser worker/gateway. `snirf.ts` adds the separately imported [scoped standard recording route](../../../docs/optical/OBELAB-SNIRF.md) with exact native subject/tag pins and full scoped native data access. The optional Node entries live in their own integration folder and reuse the existing isolated LSL or HDF5 owners. No direct BLE/serial or proprietary file decoder is claimed.

Raw precision,units,timestamps,XML,auxiliary/quality/marker channels and native runtime tools remain available. Quantities and exact stream keys come from the host's observed source. The helper never selects the first discovered stream,assumes a universal channel order or derives hemoglobin from intensity.

Selected baseline3/3 complete; overall partial/access-gated. `markers.ts` owns the pure numeric Byte encoder; the existing optional Node TCP port can send explicit external task events. It is not a sensor wire decoder or recording acknowledgment. [Final source/model/resource evidence](../../../docs/optical/OBELAB-AUDIT.md). Priority7 continues with Hamamatsu.

<!-- generated driver guide -->

## OBELAB NIRSIT optical data

<img src="../../../assets/icons/obelab.svg" width="28" height="28" alt="Optical source integration">

Priority 7, OBELAB **3/3 selected steps complete; overall partial/access-gated**: the observed LSL/common profile described here plus the separately imported [scoped standard recording route](../../../docs/optical/OBELAB-SNIRF.md). This guide covers host-declared NIRSIT provenance and the historical Lite Adult/Kids channel reference. Core entry: `health-codec/local/obelab`. Optional Node entry: `health-codec-node/obelab`. This is not a proprietary radio driver or a guarantee that every vendor software/version publishes LSL. The [final audit](../../../docs/optical/OBELAB-AUDIT.md) documents numeric task markers, resource proofs and remaining proprietary contracts. Priority7 continues with Hamamatsu.

## Minimal Node workflow

```js
import { createHealthApi } from 'health-codec/api';
import { nirsitDevice } from 'health-codec-node/obelab';

// Discover/inspect this publisher first. Keys, quantities and units must match its actual descriptor.
const head = createHealthApi({
  head: nirsitDevice({
    uid: observedUid,
    model: 'nirsit-lite-adult', // host-declared provenance, not device attestation
    channels: [
      {
        key: 'channel:0',
        quantity: 'intensity',
        unit: 'counts',
        wavelengthNm: 780,
        physicalChannel: 1,
      },
    ],
  }),
}).device('head');

try {
  await head.start({
    libraryPath,
    source: authorizedSource,
    batchSamples: 128,
    capacitySamples: 4096,
  });
  const r = await head.getNirs();
  if (r.status === 'ok') consume(r.data.nirs, r.raw);
} finally {
  await head.disconnect();
}
```

The example's key, unit, wavelength and physical-channel association are illustrative host assertions, not a default publisher schema. Use the existing `resolveLslStreams` to inspect exact UID, labels, units, format, clock and publisher XML. Rediscover/create a new definition if the UID changes. No fallback to first stream, name match, nearest device or automatic reconnect occurs.

The optional Node route reuses one isolated existing LSL session. liblsl/native bridge dependencies are needed only when starting that route and remain separately installed; no OBELAB SDK, analysis tool, MATLAB runtime or vendor database is loaded or bundled. Core imports do not start I/O. Units and source permissions remain explicit in the shared NIRS/LSL workflow;see [NIRS](../../../docs/optical/NIRS.md) and [native bridges](../../../docs/api/BRIDGES.md).

## Browser and custom hosts

`nirsitGatewayDevice(config, options?)` from the core entry uses the existing browser gateway worker and authenticated local host. Its setup takes the usual `url`,`token`,`streamId` and optional `workerUrl`;the host must independently pin the permitted publisher and target user. The browser does not acquire native LSL/UDP by itself.

`nirsitDevice(config,{connect,...bounds})` from the core entry accepts a concrete owned `NirsLslConnection`;its native type survives on `.api.connection()`. `nirsitConfig(rawConfig)` is the standalone mapping/snapshot helper for existing generic `nirsDevice` adapters. Pass original declarations to the NIRSIT factories;derived `nirsit` reference fields are reserved and cannot be injected as input. Model variants are `nirsit`,`nirsit-lite-adult`,`nirsit-lite-kids`. NIRSIT ON/ON+, SPORTS and other models are not silently mapped to these references.

## Expected input/output and native access

| Surface | Contract |
| --- | --- |
| `uid` | Exact observed native UID;verified by the existing NIRS source validator. |
| `model` | Explicit host provenance only. It does not authenticate hardware or firmware. |
| `channels` | Exact source key, quantity and native unit (including empty string for unknown), optional observed wavelength/quality keys/source-detector IDs. No default order, rate, scale or physiological meaning. |
| `physicalChannel` | Optional explicit Lite reference association;not inferred from an ordinal, label or source key. Derives only reference `S#`/`D#` and checked historical metadata. Conflicting IDs and reference-unsupported18/21 refuse automatic mapping. Omit it and provide independently verified native mapping for another contract. |
| `probe` | Optional actual host-declared optode geometry/length unit/coordinate system. A channel midpoint or estimated atlas coordinate is not an optode coordinate. Derived IDs must exist if a probe is supplied. |
| `getNirs()` / `stream('nirs')` | Familiar bounded NIRS results. Selected channel wrappers carry typed `.nirs` declarations, including optional `.nirs.nirsit` reference metadata. `data.nirs.nirs.config` and `.descriptor` retain mapped configuration and actual publisher XML. |
| `raw` | Original batch with all source channels, unchanged native arrays/timestamps, precision, sequence, clock, rate and buffer/capacity/loss evidence. Unselected markers, quality and motion remain raw;they are not discarded or interpreted. |
| `.api.connection()` | Concrete native connection, including actual `clockCorrection()` where provided. Correction evidence stays separate from original timestamps. No proprietary calibrate/start/LED/control commands are invented. |
| `.api.stats()` / `.api.lastCloseResult` | Existing pull/resource counters and acknowledged versus forced cleanup. No polling/history/retry loop is added by this profile. |

Numeric formats retain their native precision, including exact integer counts and Float32/Float64;NaN, zero, negative and unknown values remain unchanged. Optical density, raw intensity, processed oxy/deoxy/total hemoglobin, saturation, auxiliary and unknown quantities remain distinct host declarations. Intensity is never automatically converted using assumed pathlength/extinction/calibration parameters. A reading's common channel values share its raw array;no second waveform copy or per-sample worker is introduced.

## Lite channel-reference scope

The source is the manufacturer's [2022 channel-information document](https://www.obelab.com/upload_file/notice/editor/NIRSIT_LITE_Channel_Information%2812%29.pdf), page20 (zero-based19), visually inspected and hashed in the audit. `nirsitLiteChannel(model, channel)` returns an immutable typed row for1..21:source/detector indices, nominal separation, availability, model and evidence identifier. The source has21reference rows;that is not a claim that21channels are available on each model/firmware. No atlas illustrations, anatomical lookup tables or PDFs are distributed.

Standard channels1..15 have30mm Adult/25mm Kids reference spacing.16/19 are8mm short references. Adult17/20 are20mm;18/21 are35mm and explicitly not supported in that reference. Kids auxiliary distances17/18/20/21 remain `null`:the document's merged cells, Kids diagram and older manual differ. These are recorded uncertainties, not approximate probe coordinates or automatic current-firmware assumptions. Estimated anatomical labels are not inferred for an individual's head.

## Source/format audit and remaining work

The manufacturer's [analysis manual3.1.0](https://obelab.com/upload_file/down/%5BOBELAB%5DNIRSIT_Lite_Analysis_Tool_Manual_v3.1.0_ENG.pdf) describes DB-to-MAT processing and several Excel exports. Raw and preprocessed/MBLL results have different sheets and context. Export screenshots alone do not establish complete cross-version workbook/database layouts. No raw/filtered/processed files are treated as interchangeable.

The [user manual3.5](https://obelab.com/upload_file/down/%5BOBELAB%5DNIRSIT_Lite_Manual_v3.5ENG.pdf) documents serial-port workflows through BLED112 and an OBELAB dongle. It does not supply complete GATT/serial sensor framing, controls or identity semantics. Radio availability is not itself a decoding contract.

An [original research LSL example](https://github.com/CognitiveAutonomy/Site_Visit_2024_ITSDemo/blob/f90538bdb883fde5cd9473ecd53f16b4e8d39c46/QuadrotorEnv/lsl_demo_code.py) provides evidence of a particular observed source, not a vendor-wide schema. It selects the first stream, extracts a subset, rebases timestamps and accumulates an unbounded history;none of those behaviors are ingestion defaults here. The complete schema and unspecified values are not guessed from its array indexes. Source was inspected only, not executed or packaged.

The [SNIRF standard project](https://github.com/fNIRS/snirf) lists OBELAB among exporters. Exact model/software/SNIRF-version/time/measurement/probe/aux/event compatibility and authorized vectors remain to be checked against our existing [SNIRF reader](../../../docs/files/SNIRF.md). Generic standard support is not recorded as confirmed vendor-file acceptance. Direct BLE/serial/SDK acquisition and other proprietary file formats remain unimplemented pending their actual contracts.

## Focused validation

Eleven new core profile/reference checks plus16shared NIRS regressions pass. Two actual liblsl checks pass using original synthetic optical publishers:the optional Node handle and the shipped browser gateway code executing in an owned Node worker through authenticated HTTP to a real native inlet. This worker proof is not an actual browser-engine or physical headset test. Native timestamps, Float64 precision, NaN, all raw channels, model-specific reference metadata, clock tools, demand-only pulls and cleanup are covered. Core/Node literal hints are checked. No vendor software, patient recording or headset was used. Physical/device/firmware/account acceptance remains priority1, last.

A real offline tarball install also passes with only `health-codec` and `health-codec-node`, no workspace links or optional peers. Both Node import/construction and core observed-profile use work without loading a native backend. This brings the focused total to 30;starting an actual native inlet still requires the separately installed host runtime.
