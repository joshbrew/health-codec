# Artinis OxySoft / Brite Connect LSL

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [Guide](../../../docs/optical/ARTINIS-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Observed OxySoft/Brite LSL, gateway and scoped standard SNIRF**

Actual liblsl/browser path checked. Proprietary formats, direct radio/controls and current models remain gated.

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

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/optical/ARTINIS-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/optical/ARTINIS-AUDIT.md) as `setup`.

`config` uses `ArtinisConfig { channels, uid }`. `options` uses `NirsDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { artinisDevice } from 'health-codec/local/artinis';

const sensor = artinisDevice(config, options);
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

| While connected | `artinisDevice` |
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
<summary>artinisGatewayDevice · health-codec/local/artinis</summary>

Supply `config`, `input` when creating the driver. See the [driver guide](../../../docs/optical/ARTINIS-AUDIT.md) for the accepted values.

`config` uses `ArtinisConfig { channels, uid }`. `input` uses `PinnedNirsGatewayOptions { gateway }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { artinisGatewayDevice } from 'health-codec/local/artinis';

const sensor = artinisGatewayDevice(config, input);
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

| While connected | `artinisGatewayDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close`, `read`, `clockCorrection` |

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
<summary>artinisDevice · health-codec-node/artinis</summary>

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/optical/ARTINIS-AUDIT.md) for the accepted values.

`config` uses `ArtinisConfig { channels, uid }`. `options` uses `PinnedNirsDeviceOptions { native }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { artinisDevice } from 'health-codec-node/artinis';

const sensor = artinisDevice(config, options);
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

| While connected | `artinisDevice` |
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
<summary>artinisSnirfDevice · health-codec/files/artinis</summary>

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `options` when creating the driver. See the [driver guide](../../../docs/optical/ARTINIS-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/optical/ARTINIS-AUDIT.md) as `setup`.

`options` uses `ArtinisSnirfOptions { expected }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { artinisSnirfDevice } from 'health-codec/files/artinis';

const sensor = artinisSnirfDevice(options);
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

| While connected | `artinisSnirfDevice` |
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
<summary>artinisSnirfDevice · health-codec-node/artinis/snirf</summary>

**Node host** · `health-codec-node` requires h5wasm@0.10.3 and the selected SNIRF file.

Supply `options` when creating the driver. See the [driver guide](../../../docs/optical/ARTINIS-AUDIT.md) for the accepted values.

`options` uses `ArtinisSnirfFileOptions { path, expected }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { artinisSnirfDevice } from 'health-codec-node/artinis/snirf';

const sensor = artinisSnirfDevice(options);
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

| While connected | `artinisSnirfDevice` |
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

[integration.json](integration.json) records the documented OxySoft/Brite Connect
LSL route. [device.ts](device.ts) applies host-declared provenance to the shared
NIRS factory. [../../../NIRS.md](../../../docs/optical/NIRS.md) describes exact UID/channel
mapping and native/gateway setup. Vendor configuration and model/clinical
acceptance remain separate; no proprietary native SDK is bundled.

The selected baseline is3/3 complete: [../../../ARTINIS.md](../../../docs/optical/ARTINIS.md)
documents canonical live/native/gateway and scoped standard recording factories.
[../../../ARTINIS-AUDIT.md](../../../docs/optical/ARTINIS-AUDIT.md) records the final source/model/resource
sweep and remaining proprietary/direct-radio/current-model contract boundaries.

<!-- generated driver guide -->

## Artinis: selected baseline 3/3

Observed-LSL profile,host-fixed native/gateway setup,scoped standard recordings and final source/model/resource audit are complete. **Overall Artinis remains partial/contract-gated** for proprietary files,direct radio/acquisition controls and current vendor/model acceptance. [ARTINIS.md](../../../docs/optical/ARTINIS.md) is the canonical workflow;[artinis-final-audit.json](../../../evidence/audits/artinis-final-audit.json) records evidence and follow-ups. Physical/current acquisition acceptance remains priority1,last.

| Boundary | Implemented scope and remaining requirements |
| --- | --- |
| OxySoft / Brite Connect observed LSL | Explicit UID/channel/unit projection;optional exact observed publisher/name/rate/clock/format/XML/all-channel pins. No universal vendor channel order or label parser. |
| Native liblsl inlet | One existing isolated child;host fixes library/source/UID/native limits and empty setup cannot retarget it. Full typed native reads/frame/correction/close remain available. |
| Browser gateway | One existing browser module worker;host fixes endpoint/token/stream/worker URL. Actual browser to authenticated native liblsl verified;not browser UDP or direct sensor Wi-Fi/Bluetooth. |
| Standard SNIRF1.0/1.1 | Canonical core reader and optional readonly HDF5/file HTTP with exact SubjectID/tag selection and native API subject scoping. Raw/processed measurements,probe,aux/stim and extensions preserved. |
| Separate live event/physiology sources | Original native channels/unknown metadata retained. No separate marker stream,clock correction,patient mapping or clinical quantity is silently merged/inferred. Explicit existing LSL tools can consume separately authorized streams. |
| Proprietary `.oxy3/.oxy4/.oxyproj` | No new parser,COM/SDK invocation,raw optical/calibration or processing conversion claim. Need exact versioned format/runtime and authorized examples;standard SNIRF is a separate route. |
| Direct radio / vendor acquisition controls | No UUID/page/command/ack/firmware handshake inferred from vendor app support. Need complete exact-model protocol and safe lifecycle contracts. |
| Hardware/model families | Brite-family brain systems and OxyMon/PortaMon/PortaLite/OctaMon contexts remain distinct. A metadata declaration or standard file is not firmware/model/geometry/medical-use attestation. |
| Unannounced vendor processing changes | Metadata checks cannot detect a processing/UI change that the publisher does not describe. Lock the pipeline for a session;re-observe/reconnect after changes. No zero/NaN repair,unit conversion or signal-quality guess. |

Primary context:manufacturer [OxySoft](https://artinis.com/oxysoft),[Brite Connect](https://artinis.com/brite-connect),[device overview](https://artinis.com/device-overview),and version-specific acquisition documentation. The pinned SNIRF standard and historical original-author label consumer remain distinguished in prior audits. Public product compatibility is route evidence,not an implementable direct radio or universal stream schema. No blanket vendor-approval requirement is asserted where the missing item is an exact contract. No vendor app,SDK,firmware,account or vendor recording was run or redistributed.

Final hardening snapshots data-only gateway settings before use,rejects accessor-backed/unknown options,and bounds endpoint/worker URLs as well as credentials/stream choice. The copied worker URL cannot be changed after construction. Startup cancellation terminates the owned worker and late readiness cannot activate it. This extends existing host pins;there is no new authentication format or backend.

Five final regressions supplement the34route/regression checks:accessor/unknown-option rejection,bounded URL/credential/worker settings,independent worker-URL/transport snapshots,cancelled readiness fencing,and16384structural frames retaining native array identity with zero idle prefetch. The resource statements concern owned buffers/control flow,not measured total process RAM or a physical throughput/latency guarantee. Publisher pins run at setup,not per frame;the shared NIRS route keeps existing sample/point/retained-byte caps. Recording streams remain finite and scoped;no dense recording history is retained by the facade.

The final end-to-end proof uses an installed browser's real module workers,origin-bound authenticated WebSocket gateway and an actual isolated liblsl inlet fed by an original synthetic outlet. Exact double64 values,zeros,NaN/Infinity,unselected channels,XML and native timestamps survive;setup and idle add zero waveform pulls. Source correction stays separate clock evidence. Client disconnect is followed by acknowledged native cleanup. This closes the earlier Node-worker embedding gap without claiming physical vendor acceptance. The native library and optional HDF5 backend are loaded only by explicitly chosen runtime routes;core/import/construction remain inert.

Core/Node strict hints,registry/ownership pointers,package archives and offline installs without optional backends cover the public boundaries. Shared SNIRF setup/selection/error identity is reused by Artinis and OBELAB. No backend binaries,source credentials or vendor artifacts are packaged. Priority7 advances to NIRx;remaining contracts stay in the tracked follow-up queue.
