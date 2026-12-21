# Near-infrared / fNIRS LSL

<!-- generated overview -->

[All drivers](../README.md) / [Optical sensors and NIRS](../README.md#optical-sensors-and-nirs) · [Detailed guide](../../../docs/optical/NIRS.md) · [API reference and types](#api-reference-and-types)

**Read near-infrared measurements from a running experiment.** Select the optical LSL stream. Match the channels, wavelengths and sensor positions to the experiment.

**External resources** · [NIRx file formats](https://nirx.net/file-formats)

<details>
<summary>Supported formats and testing limits</summary>

Explicit optical LSL source and browser gateway

Typed wavelengths/geometry/quality and isolated inlet implemented. Vendor publisher schema, clocks and physical acceptance required.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read near-infrared measurements (NIRS) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

The optional Node LSL inlet needs koffi@3.3.3, liblsl and a running publisher.

### Near-infrared measurements (NIRS) · LSL feed · `nirsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/optical/NIRS.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `uid`, `channels`. |
| `options` | Settings for this driver. `NirsDeviceOptions`. |
| `setup` | The input for your inlet opener. Pass an empty object if your opener already knows which publisher to use. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { nirsDevice } from 'health-codec/local/nirs';

export async function runSensor({ input, options, setup }) {
  const sensor = nirsDevice(input, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getNirs();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `nirs`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

**No data?** Check that the publisher is sending data and that its ID still matches. Restarting a publisher can change its ID.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Near-infrared measurements (NIRS)** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,
});

try {
  const batch = await recording.getBatch();
  if (batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  }
} finally {
  await recording.stop();
}
~~~

Call `await recording.getBatch()` again before stopping to get the next unread group. After the last group it returns `undefined`. [Set a deadline or read several devices](../../../docs/api/RECORDING.md#wait-for-a-batch).

#### Record numeric samples in batches

Use this for automatic updates. This example runs for up to ten seconds and keeps the latest 4,096 samples per channel in memory. Replace the log with your storage call to keep each group.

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

[API reference and types for `nirsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) records routes and public factories.
See [../../../NIRS.md](../../../docs/optical/NIRS.md) for setup, quantities, limits and gates.
[lsl.ts](lsl.ts) owns the typed semantic mapping and exact-source checks;
[gateway.ts](gateway.ts) selects the existing browser worker transport.
Optional `health-codec-node/nirs` owns liblsl in the existing isolated host.
Actual vendor/model and clinical validation remain pending.

<!-- generated driver guide -->

## Near-infrared and fNIRS data

[Muse S Athena raw optics](../../../docs/eeg/MUSE-ATHENA.md) is available through a separate version-gated native profile. Sixteen canonical SDK optical rows do not supply verified wavelengths, optode geometry, active masks or hemoglobin conversion.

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

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Near-infrared measurements (NIRS) · LSL feed · Core · nirsDevice

`health-codec/local/nirs` · [Type declarations](../../../dist/local/nirs.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `nirsDevice(input, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getNirs()` | `result.data.nirs` |
| `device.subscribe('nirs', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('nirs')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('nirs', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof nirsDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof nirsDevice>[0];
  options: Parameters<typeof nirsDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof nirsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getNirs']>;
type Reply = Awaited<ReturnType<Device['getNirs']>>;
type NirsData = typeof result.data.nirs;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to Optical sensors and NIRS](../README.md#optical-sensors-and-nirs) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
