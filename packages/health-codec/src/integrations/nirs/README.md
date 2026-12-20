# Near-infrared / fNIRS LSL

<!-- generated overview -->

[Driver directory](../README.md#optical-sensors-and-nirs) · [Guide](../../../docs/optical/NIRS.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Explicit optical LSL source and browser gateway**

Typed wavelengths/geometry/quality and isolated inlet implemented. Vendor publisher schema, clocks and physical acceptance required.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

The optional Node LSL inlet needs koffi@3.3.3, liblsl and a running publisher.

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### LSL feed · `nirsDevice`

#### Setup

Supply `input`, `options` when creating the driver. See the [driver guide](../../../docs/optical/NIRS.md) for the accepted values. Pass the [connection or input settings](../../../docs/optical/NIRS.md) as `setup`.

`input` uses `NirsConfig { uid, channels }`. `options` uses `NirsDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirsDevice } from 'health-codec/local/nirs';

const sensor = nirsDevice(input, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getNirs();

  if (result.status === 'ok') {
    console.log(result.data.nirs);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `nirsDevice` |
| --- | --- |
| Read once | `getNirs()` |
| Stream names | `nirs` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `nirs` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('nirs', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**nirs** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  onBatch(batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
  console.log(recording.latest(10));
} finally {
  clearTimeout(timer);
}
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('nirs')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 4) {
      await saveBatch(pending.splice(0));
    }
    if (++count === 10) break;
  }
} finally {
  if (pending.length) await saveBatch(pending.splice(0));
}
~~~

#### Handle events and stops

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('nirs', {
  onData(data, reading) {
    console.log(reading.receivedTimeMs, data);
    return ++count < 10;
  },
  onError(error) {
    console.error(error);
  },
  onStop(end) {
    console.log(end.reason);
  },
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

[integration.json](integration.json) records routes and public factories.
See [../../../NIRS.md](../../../docs/optical/NIRS.md) for setup, quantities, limits and gates.
[lsl.ts](lsl.ts) owns the typed semantic mapping and exact-source checks;
[gateway.ts](gateway.ts) selects the existing browser worker transport.
Optional `health-codec-node/nirs` owns liblsl in the existing isolated host.
Actual vendor/model and clinical validation remain pending.

<!-- generated driver guide -->

## Near-infrared and fNIRS data

[Muse S Athena raw optics](../../../docs/eeg/MUSE-ATHENA.md) is available through a separate version-gated native profile. Sixteen canonical SDK optical rows do not supply verified wavelengths,optode geometry,active masks or hemoglobin conversion.

`health-codec/local/nirs` provides a typed `getNirs()` / `stream('nirs')`
handle over an explicitly selected LSL source. `health-codec-node/nirs` supplies
the isolated native inlet; `nirsGatewayDevice` uses the existing browser worker
and authenticated gateway. Construction does no I/O. No vendor SDK is bundled.

NIRx documents NIRStar/Aurora LSL outputs; Artinis documents OxySoft/Brite
Connect LSL outputs. `nirxDevice` and `artinisDevice` are convenience factories
over the same explicit mapping, with host-declared vendor provenance. They do
not identify physical hardware, control vendor software, or certify models.

## Discover, map, read

Start the vendor application's LSL output. Discover it with
`resolveLslStreams` from `health-codec-node`, inspect its channel labels, units
and XML, then select the **observed exact UID**. A UID changes when a publisher
restarts; rediscover and create a new definition instead of silently attaching
to a different source. The native LSL bridge exposes ordinal keys `channel:0`,
`channel:1`, etc. Labels and publisher XML remain in the descriptor.

```js
import { createHealthApi } from 'health-codec/api';
import { nirsDevice } from 'health-codec-node/nirs';

// These declarations must match this publisher, not a generic vendor template.
const optical = nirsDevice({
  uid: observedUid,
  channels: [
    {
      key: 'channel:0',
      quantity: 'intensity',
      unit: 'counts',
      wavelengthNm: 760,
      sourceId: 'S1',
      detectorId: 'D1',
    },
    {
      key: 'channel:1',
      quantity: 'intensity',
      unit: 'counts',
      wavelengthNm: 850,
      sourceId: 'S1',
      detectorId: 'D1',
    },
  ],
  probe: {
    lengthUnit: 'mm',
    sources: [{ id: 'S1', position: [0, 0, 0] }],
    detectors: [{ id: 'D1', position: [30, 0, 0] }],
  },
});
const health = createHealthApi({ head: optical });
const head = health.device('head');

try {
  const setup = await head.setup({
    libraryPath,
    source: authorizedSource,
    batchSamples: 128,
    capacitySamples: 4096,
  });
  if (setup.status !== 'ready')
    throw new Error('Optical inlet unavailable');
  const reading = await head.getNirs();
  if (reading.status === 'ok') {
    consume(reading.data.nirs.channels, reading.raw);
  }
} finally {
  await head.disconnect();
}
```

The chosen numeric values, wavelengths and geometry above are illustrative,
not inferred device specifications. Exact empty/unknown units can be declared
when that is what the publisher actually reports. Do not rename a measured
intensity channel to hemoglobin concentration.

`NirsConfig` supports distinct `intensity`, `opticalDensity`, `oxyHemoglobin`,
`deoxyHemoglobin`, `totalHemoglobin`, `saturation`, `auxiliary` and `unknown`
quantities. Optional source/detector IDs, wavelength and quality-channel keys
retain literal type hints. Probe coordinates retain their supplied length unit
and coordinate-system name. Declarations are snapshotted and frozen.

`reading.data.nirs` retains original batch timestamps, sequence, clock,
sample-rate and capacity/loss metadata, with selected channel wrappers carrying
their `nirs` declaration. Its `.nirs.config` and `.nirs.descriptor` retain the
mapping and complete bridge descriptor/XML. `reading.raw` is the original
unprojected batch, including unselected quality and auxiliary channels. Native
sample arrays are shared with the projection, not copied or converted.

Float32/Float64, integer and BigInt64 formats remain native. NaN sample values
are retained; they are not zero-filled. Auxiliary/unknown string streams retain
Unicode and embedded NUL. Optical quantities must be numeric. Quality codes
are not converted into universal pass/fail thresholds. No Beer–Lambert
conversion, pathlength assumption, calibration, clinical threshold or SpO2
estimate is supplied by this transport layer.

## Browser and custom connections

```js
import { nirsGatewayDevice } from 'health-codec/local/nirs';

const head = createHealthApi({ head: nirsGatewayDevice(mapping) }).device(
  'head',
);
await head.setup({
  url: gatewayUrl,
  token: authorizedToken,
  streamId: approvedGatewayStream,
});
const reading = await head.getNirs();
await head.disconnect();
```

The gateway host must register an LSL inlet selected by the same exact UID and
enable `includeXml: true`. Restrict its allowed origins and stream operations;
the host authorizes the participant and source identity. Publisher labels/XML
never grant account access. See [BRIDGES.md](../../../docs/api/BRIDGES.md) and the optional
[Node gateway guide](../../../../health-codec-node/README.md) for installation and server
ownership. Native UDP/liblsl and vendor applications run on that host, not in
the browser. Existing binary transport and worker machinery are reused.

For an existing owned inlet, `nirsDevice(mapping, { connect })` from the main
package accepts the structural `NirsLslConnection` contract. Its ready response
must contain exactly one verified LSL descriptor and a source identity; `read`
returns a bridge batch or null. Concrete connection methods retain type hints
under `head.api.connection()`. With the Node/gateway inlet,
`.clockCorrection()` explicitly returns offset/uncertainty seconds. This does
not rewrite original timestamps or create a UTC timebase.

## Capacity, consistency and lifecycle

Selection validates descriptor UID, native format, channel keys/units, quality
references and supplied geometry. Each batch must retain source ownership,
stream/clock/rate, channel order/units/format and increasing sequence. Source
or schema changes fail and close the owned connection instead of changing
meaning mid-session. Sequence gaps are not proof of device-level sample loss.

Default limits are 4,096 samples, 262,144 raw channel points and 8 MiB retained
backing allocations/string storage per batch. Options can raise these to
65,536 samples, 16,777,216 points and 64 MiB. All raw channels and whole backing
buffers count, including unselected quality channels. Config metadata is capped
at 512 KiB; descriptor metadata at 1 MiB. Native LSL and wire limits can impose
lower ceilings. Limits reject oversized input instead of truncating channels.

Reads are demand-driven with bounded empty-read backoff. Returning from a
getter/iterator releases the consumer lease without stopping the vendor's
global acquisition. Disconnect closes the owned inlet/worker/gateway session;
the vendor application remains its own process. Abort, setup failure and
schema faults also clean up. Native idle leases remain configurable.

## Existing and pending optical routes

Existing Blueberry/Blueberry2 and HEG profile decoders preserve raw optical
counts/ratios and their own firmware framing. Their selected streams can be
mapped to the common `nirs` metric through `profileBleDevice`. They do not
thereby become fNIRS systems with known wavelength, optode geometry or clinical
calibration. Standard pulse oximeters/PPG remain separate integrations.

| Family | Verified public route | Current status |
| --- | --- | --- |
| NIRx NIRStar / Aurora | Vendor LSL output | Exact-UID adapter implemented; actual vendor stream/model acceptance pending |
| Artinis OxySoft / Brite Connect | Vendor LSL output | Same typed adapter; actual vendor stream/model acceptance pending |
| SNIRF ecosystem: NIRx, Artinis, Kernel, Cortivision, Gowerlabs, OBELAB and others | Standard recording exports where vendor offers them | [SNIRF reader](../../../docs/files/SNIRF.md) implemented separately; vendor-file acceptance pending; no live route inferred from an export |
| Hamamatsu, Mendi, additional HEG/custom hardware | Model-specific SDK/export/protocol audit required | No invented proprietary BLE/HTTP or clinical-device compatibility claim |

## Validation and sources

16 focused semantic/lifecycle/limits/wire tests pass. Two additional tests use
the installed liblsl 1.17.7: actual outlet/discovery/inlet and the shipped browser
worker through an authenticated local gateway. These test synthetic optical
data, original clocks, ownership, no prefetch, geometry, XML and cleanup.
Strict main/Node consumer declarations pass. No physical NIRx/Artinis device,
vendor-software session, calibration or clinical acceptance was tested.

The machine-readable [coverage inventory](../../../evidence/coverage/nirs-coverage.json) distinguishes
implemented routes and remaining gates. Primary references:

- [NIRx file formats and LSL](https://nirx.net/file-formats)
- [Artinis OxySoft](https://artinis.com/oxysoft)
- [Artinis LSL and neurofeedback](https://artinis.com/blogpost-all/fnirs-in-brain-computer-interface-and-neurofeedback)
- [LSL supported-device reference](https://github.com/sccn/labstreaminglayer/blob/master/docs/info/supported_devices.rst)
- [SNIRF specification](https://github.com/fNIRS/snirf/blob/master/snirf_specification.md)
