# Tekscan observed MOVIE ASCII exports

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../docs/motion/TEKSCAN-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected movie-file exports and readonly Node worker/HTTP**

Typed matrices, native metadata and selected finite/common recording baseline checked. Direct SDK/COM/live hardware and other vendor editions remain contract-gated.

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

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Pass the [connection or input settings](../../../docs/motion/TEKSCAN-AUDIT.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`mapping` uses `TekscanMovieMapping`. `options` uses `TekscanMovieDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tekscanMovieDevice } from 'health-codec/files/tekscan';

const sensor = tekscanMovieDevice(mapping, options);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `tekscanMovieDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

Choose a metric and its request from the active configuration. This loop stops after ten readings or at the end of the stream.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Choose a stream enabled in this configuration');
}

let count = 0;
for await (const reading of device.stream(metric, request)) {
  if (reading.status !== 'ok') {
    console.error(reading.status);
    break;
  }

  console.log(reading.data);
  if (++count === 10) break;
}
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

### Other ways to connect or read

<details>
<summary>tekscanMovieDevice · health-codec-node/tekscan</summary>

**Node host** · `health-codec-node`.

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`mapping` uses `TekscanMovieMapping`. `options` uses `{ source, path, expected }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tekscanMovieDevice } from 'health-codec-node/tekscan';

const sensor = tekscanMovieDevice(mapping, options);
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', {});

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `tekscanMovieDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `stats`, `close`, `metadata`, `read` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

Choose a metric and its request from the active configuration. This loop stops after ten readings or at the end of the stream.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Choose a stream enabled in this configuration');
}

let count = 0;
for await (const reading of device.stream(metric, request)) {
  if (reading.status !== 'ok') {
    console.error(reading.status);
    break;
  }

  console.log(reading.data);
  if (++count === 10) break;
}
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

</details>

<!-- end overview -->

[integration.json](integration.json) records the observed movie-export/common/
readonly worker route. [../../../TEKSCAN-AUDIT.md](../../../docs/motion/TEKSCAN-AUDIT.md)
records the final selected baseline3/3 and remaining model/contract gates.
[../../../TEKSCAN.md](../../../docs/motion/TEKSCAN.md) documents expected I/O,native
preservation and resource limits.

[movie.ts](movie.ts) is the canonical native reader; [options.ts](options.ts)
validates configuration before I/O; [device.ts](device.ts) provides common
profile/activity/explicit-unit pressure handles. [types.ts](types.ts) defines
the native recording contract. Node delegates parsing to this same implementation
in one optional readonly worker and retains full .api hints. Shared UTF8,FD,
pull and HTTP/wire owners are listed in the manifest. No SDK,.NET runtime,
direct radio or .FSX parser is bundled. Overall vendor coverage remains partial.

<!-- generated driver guide -->

## Tekscan final selected baseline audit

Reviewed 2026-11-01. **Selected steps 3/3 complete; overall partial/contract-gated.**
The implemented contract is the observed MOVIE ASCII matrix export, with typed
common handles and an optional readonly Node file worker. This is not full
Tekscan product coverage. Priority8 now continues with Bertec controls;
physical/live-account acceptance stays priority1, last.

[Usage and full I/O](../../../docs/motion/TEKSCAN.md) · [machine-readable evidence](../../../evidence/audits/tekscan-final-audit.json)
· [historical parser audit](../../../evidence/audits/tekscan-step1-audit.json)
· [historical route audit](../../../evidence/audits/tekscan-step2-audit.json).

## Implemented routes

| Entry | Contract |
| --- | --- |
| `health-codec/files/tekscan` | Browser/worker-safe `openTekscanMovie`, inert option validator, native types and `tekscanMovieDevice` for an explicit connector. |
| `health-codec-node/tekscan` | Host-pinned `openTekscanMovieFile` and inert `tekscanMovieDevice` registration; one lazy readonly file worker. No vendor SDK or .NET runtime. |
| Existing acquisition server | Host registers the file, source, native version/hardware/sensor declarations and getter mapping; browser uses the existing authenticated HTTP handles and canonical wire. Remote setup is `{}`. |

`getProfile()` does not consume a frame. `getActivity()` retains the complete
native reading; `getPressure()` requires an explicitly selected physical unit
matching the literal native declaration. Raw counts cannot become pressure through
that getter. `.api.connection()` retains the concrete connector's methods and
close receipt hints. All frame getters/streams share one exclusive cursor.
Process a single activity/native frame when multiple projections must refer to
the same sample; consecutive getters consume consecutive frames.

Original header order, unknown fields, raw rows, status strings, blank cells,
zero, negative zero, nonfinites and unsafe integer BigInts are preserved.
Neither calibration nor unit conversion, rotation, mirroring, cropping or
inactive-cell removal is applied. Original frame text and explicit elapsed
seconds remain separate from host source identity. Missing elapsed time is not
synthesized from the header period or parsed as UTC. A custom connector must
retain pinned source/header identity, exact matrix dimensions/cell count,
declared frame-number range and boolean completion; malformed readings close
before common results are exposed. This validation does not attest to physical
calibration or truthful host declarations.

## Model and format boundaries

| Family / route | Audited coverage |
| --- | --- |
| FSCAN6.33 | Exact original public MOVIE ASCII fixture; 205 frames,60×21, literal KPa. |
| ISCAN6.10I | Exact original public MOVIE ASCII fixture; 309 frames,28×28, literal raw counts. |
| Current FootVIEW/F-Scan GO | Manufacturer export/manual context reviewed. New sensor/graph/header/version variants need exact examples and declarations. |
| BPMS/CONFORMat | Multimat/export product context; no inferred composite coordinates or automatic single-matrix mapping. |
| Dental T-Scan | Historical raw-sensel export context; no current dental-format or physical-pressure-unit claim. |
| FlexiForce/FlexiPot | Analog sensor/acquisition context; a named ADC/acquisition,unit and calibration contract is required. No assumed BLE protocol. |
| Live pressure-mapping SDK | Separate Windows/.NET native API contract; no direct binding implemented. |
| DRT/.FSX | Separate recording-reader API/format contract; no proprietary parser implemented. |
| TPSS research RPC | Inspected summary/control research API; not the complete native matrix,clock,auth or production ownership contract. |

The public manufacturer pages establish route availability, not a complete ABI.
The historical vendor-authored HardwareDemo/ReadFSXDemo include calibration or
equilibration effects and do not establish a modern readonly interface. No vendor
DLL, R package, research service or calibration/control example was executed or
redistributed. Missing exact contracts are tracked requirements, not an invented
blanket approval requirement for all Tekscan access.

## Resources and ownership

The parser retains one matrix and one frame-header lookahead, without an
unbounded recording cache. Native rows are flat row-major arrays; common/native
projections share the same frame/cells/header references. One structured-clone
frame transfer occurs at the Node worker boundary; fixed metadata is sent once.
HTTP encoding uses the existing object-reference deduplication rather than
introducing a second application data format.

Defaults are 262144 cells,1million frames,64KiB header,8MiB frame and64 code units
per token. Hard caps are 1million cells,10million frames,1MiB header,32MiB frame
and4096 code units per token, with each dimension at most4096. The bounded source
defaults to256MiB file,64KiB line/chunk and15s read deadline; configured hard caps
are8GiB file,1MiB line/chunk and300s read deadline. UTF8/BOM, chunk boundaries,
terminators and trailing EOF are checked by the shared text reader.

The Node worker has one pending request and no idle polling, per-frame worker,
prefetch or sample history. Normal close waits for parser/file acknowledgment
and actual worker exit. Abort, read fault, pending-read close or request deadline
can require forced termination, also awaited through actual exit.
`{forced,workerExited}` distinguishes those outcomes. Request timeout defaults
30s (cap300s); graceful-close acknowledgment defaults2s (cap30s). Waiting for
actual exit can extend beyond that acknowledgment budget. A128MiB V8 old-space
limit is not a bound on total process RAM, native/array memory or teardown latency.

The Node owner opens only a regular file readonly and checks its descriptor
identity,size and modification time around bounded reads. It does not claim
cross-process exclusive ownership or adversarial content immutability.
Externally supplied `BinaryFileSource` remains host-owned. File paths, source,
expected declarations and all limits are copied/validated before worker I/O;
unknown fields/accessors are rejected. No optional backend is installed for this
route or for unrelated package users.

## Validation and practical limits

- **34 focused tests:** 15 parser,7 common configuration,2 final contract/resource
  tests and10 Node worker/HTTP/lifecycle tests. The final tests include8192
  structural frames, shared native references, zero idle waveform pulls,
  malformed-connector closure, exclusive native reads and startup-abort reopen.
- **514 public-reference frames /500556 cells:** independently compared every
  cell, raw row/header digest and literal unit against a Python stdlib parser.
  Fixtures and original-author code are development references, not packaged.
- **Actual browser module workers:** native Blob/UTF8 reader and browser →
  authenticated HTTP → acquisition worker → readonly file worker. Original
  statuses,BigInt,nonfinites,missing elapsed time, shared frame and finite EOF
  survived the current route. Workers and server acknowledged cleanup.
- Strict core and Node consumer types check native/common methods and expected
  results. Offline core-only and core+Node tarball installations exercise public
  imports and readonly worker cleanup without optional backends or workspace links.

These are code, reference and synthetic transport checks. The8192-frame test is
a structural demand/identity check, not a full-size matrix throughput or peak-RAM
benchmark. The two original public fixtures are older exports, not live current
hardware. No physical device, current vendor recording, SDK/.NET/.FSX runtime,
direct radio or Tekscan-specific socket/hardware timing acceptance is claimed.

## Named follow-ups

1. Direct live SDK: exact installed ABI/version, complete method/error declarations,
   source/units/calibration/clocks and handle/buffer lifetime contract.
2. DRT/.FSX: exact readonly API/lifetime contract or complete versioned format.
3. Additional/current exporter models: sensor/graph/table/multimat/dental/acquisition
   variants, metadata, units, statuses, clocks and complete examples.
4. Priority1 acceptance: authorized current recordings and physical device/model,
   firmware/platform/permission/calibration/timing and sustained acquisition.

## Primary sources

- [Pressure-mapping SDK](https://www.tekscan.com/products-solutions/software/pressure-mapping-software-development-kit-sdk)
  and [DRT](https://www.tekscan.com/products-solutions/software/data-reader-toolkit-drt).
- [FootVIEW](https://www.tekscan.com/products-solutions/software/footview),
  [BPMS](https://www.tekscan.com/products-solutions/systems/body-pressure-measurement-system-bpms-research),
  [historical T-Scan9](https://www.tekscan.com/news/new-t-scan-software-version-90)
  and [sensor technology](https://www.tekscan.com/company/technology).
- [Pinned original public fixtures and consumer](https://github.com/Telfer/pressuRe/tree/f847da53df27edbdf95a948c93426372207261fb).
  No consumer transformations were adopted. Exact fixture blobs,digests and
  independent comparisons are recorded in the historical parser audit.
- [Pinned research-hosted vendor examples and TPSS sources](https://github.com/SobinovLab/tekscan_pressure_sensor_server/tree/425d971274f4fa4448e6a22f483b3a69e4356e94).
  Inspected only. Full source tuples and boundaries are in the final audit JSON.
