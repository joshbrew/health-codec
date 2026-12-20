# Shimmer3/3R SDK interoperability and native Shimmer3

<!-- generated overview -->

[Driver directory](../README.md#biosignals-and-biofeedback) · [Guide](../../../docs/biofeedback/SHIMMER.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Shimmer3 BrainFlow or supplied3/3R SDK over Bluetooth/serial**

Actual native playback and host adapter checked. Physical3/3R, Verisense, dock and independent wire acceptance remain separate.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · BrainFlow board session · Host session. Expand the other options below for their setup and examples.

### BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Match the exact board model below. Supply the BoardController path, source identity and the connection settings for that model. Include `source`, `libraryPath` in `setup` (`BrainFlowProfileSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = brainFlowProfileDevice('shimmer3');
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getAccelerometer();

  if (result.status === 'ok') {
    console.log(result.data.accelerometer);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `brainFlowProfileDevice` |
| --- | --- |
| Read once | `getEcg()`, `getAccelerometer()`, `getGyroscope()`, `getMagnetometer()`, `getEda()`, `getTemperature()` |
| Stream names | `ecg`, `accelerometer`, `gyroscope`, `magnetometer`, `eda`, `temperature` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ecg`, `accelerometer`, `gyroscope`, `magnetometer`, `eda`, `temperature` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('accelerometer', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**accelerometer** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('accelerometer', {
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
  for await (const reading of device.stream('accelerometer')) {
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
const live = device.subscribe('accelerometer', {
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

#### Device commands

Request `describe` through the shared command API.

~~~js
const response = await device.command('describe');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Stop the recorder before closing the board session. A reader finishing can leave acquisition active until disconnect.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>shimmerDevice · Host session · health-codec/local/shimmer</summary>

### Host session · `shimmerDevice`

#### Setup

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`options` uses `{ model, transport, expectedDeviceId, ownership }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { shimmerDevice } from 'health-codec/local/shimmer';

const sensor = shimmerDevice(options, mapping);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor');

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

#### Readings and data fields

| While connected | `shimmerDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `close` |

Use the SDK descriptor to find each field in the frames. Match sensor settings before interpreting ECG, motion, optical or EDA values. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<!-- end overview -->

[integration.json](integration.json) records the implemented Shimmer3 native
route, Shimmer3/3R SDK interoperability and explicit pending protocol families. [../../../SHIMMER.md](../../../docs/biofeedback/SHIMMER.md)
describes exact SDK data, discarded wire fields, serial/SDK prerequisites,
nominal rate provenance and remaining Verisense/dock work.

[Direct SDK workflow](../../../docs/biofeedback/SHIMMER-SDK.md): `client.ts` owns the host-supplied
SDK lifecycle, `snapshot.ts` bounds plain wire-safe snapshots, `device.ts` maps
explicit native fields to common getters, and `types.ts` defines expected I/O.
It imports no vendor runtime and implements no independent wire decoder.

Model configuration lives in the optional Node package's matching integration
folder. Native parsing/acquisition is isolated; no vendor package, SDK binary
or new main-package runtime dependency is introduced.

<!-- generated driver guide -->

## Shimmer devices

The implemented route is **Shimmer3 through BrainFlow 5.23**, using the OS-paired
Bluetooth SPP serial port. It runs in the existing isolated native host and
uses the same common getters, raw matrix, processing and authenticated browser
server/gateway contracts as other BrainFlow profiles.

This native route does not support Shimmer3R, Verisense, USB/dock protocols or
direct Web Bluetooth. A separate [Shimmer3/3R SDK adapter](../../../docs/biofeedback/SHIMMER-SDK.md) now
implements the common workflow over a host-supplied official browser SDK and
selected transport, retaining emitted raw/calibrated/quality fields. The vendor
SDK is not a runtime dependency or bundled decoder. Verisense/dock routes remain
separate work.

## Minimal native setup

```js
import { createHealthApi } from 'health-codec/api';
import {
  brainFlowProfileDevice,
  groupBrainFlowProfileBatch,
} from 'health-codec-node/profiles';

const health = createHealthApi({
  sensor: brainFlowProfileDevice('shimmer3', { metrics: ['ecg', 'eda'] }),
});
const sensor = health.device('sensor');

try {
  const setup = await sensor.setup({
    libraryPath: brainFlow523Library,
    source: authorizedSource,
    params: { serial_port: pairedSerialPort },
  });
  if (setup.status !== 'ready') throw new Error('Sensor unavailable');
  const result = await sensor.getEcg();
  if (result.status === 'ok') {
    const frame = groupBrainFlowProfileBatch(
      result.raw,
      sensor.api.profile(),
    );
    consume(frame.data.ecg, frame.data.eda, frame.raw);
  }
} finally {
  await sensor.disconnect();
}
```

The profile owns board ID 68 and its selected preset. Live setup requires an
explicit serial port; `allowDiscovery` cannot replace it. The host must pair
the device in its OS first. The native driver checks hardware ID 3 and rejects
Shimmer3R. Prepare reads the current inquiry/configuration; selecting a getter
does **not** enable that sensor. Configure sensors/electrodes in the vendor
software before using this route. No sensor/rate, gain, calibration, SD-logging
or firmware writes are added by this profile.

Use an official 5.23 native BoardController library matching the OS/architecture.
On 2026-10-23, the official native release is 5.23.0 while the npm `brainflow`
wrapper's latest package is 5.19.0. The npm package alone therefore does not
supply this driver. health-codec uses its own ABI binding; it does not reuse
the old JS wrapper. No SDK binary is distributed in either package.

## Data offerings and limits

Available common getters are `getEcg`, `getEda`, `getTemperature`,
`getAccelerometer`, `getGyroscope` and `getMagnetometer`, limited to the metrics
selected in the factory. All use the SDK default preset. Same-preset getters
consume different native batches. Read once and use
`groupBrainFlowProfileBatch` to obtain simultaneous metric projections from
that exact SDK batch. Arrays and timestamps are shared with `raw`.

The actual SDK descriptor supplies 20 rows:

| Native rows | SDK offering | What is preserved / not inferred |
| --- | --- | --- |
| 0 | SDK-generated package counter | Not a hardware loss counter |
| 1–3 | Accelerometer | Native ADC counts; selected IMU source/configuration matters |
| 4–6 | Gyroscope | Native counts; no invented deg/s scale |
| 7–9 | Magnetometer | Native counts; no invented physical scale |
| 10–13 | ExG channels, named `ecg_channels` by this driver | Native 16/24-bit ExG counts represented in Float64; no ECG diagnosis, universal gain or volts conversion |
| 14 | EDA / GSR | **Already converted to microSiemens and clamped by the SDK**; original GSR ADC/range word is unavailable on this route |
| 15 | Temperature field | Native uncompensated counts; not asserted to be Celsius |
| 16 | Battery | Native ADC value in raw |
| 17 | First additional/other field | Mode/packet-dependent; not automatically labelled PPG, status or another sensor |
| 18 | SDK timestamp | Software receive-time reconstruction; original device tick counter is discarded by this driver |
| 19 | Software marker | Original native marker row |

`raw` is the complete **unedited BoardController matrix**, not the original
Shimmer wire packet. The driver zero-fills inactive/missing mapped rows and
retains only one additional row; several extra wire fields can be unavailable.
A row appearing in the descriptor does not prove an enabled or valid signal.
The profile intentionally has no `getPpg` or `getHrv`. Additional row 17 alone
does not establish an optical stream. Direct wire/SDK routes are needed for
complete PPG, ExG status, original GSR counts, original tick/CRC information and
other data omitted by this native driver.

Unspecified units stay `unknown` in the shared bridge. Supply explicit native
row annotations only after verifying the model/configuration. The full native
descriptor and software/native timestamps remain accessible on `.api` and raw
data. No clinical threshold, repair, interpolation or physiological inference
is performed by health-codec.

## Configured rate versus static metadata

The static Shimmer SDK description says 512 Hz, but a prepared device can use
another configured rate. On SDK 5.22+, health-codec reads
`get_board_sampling_rate` after preparation and before acquisition starts. The
batch/descriptor rate uses that integer nominal SDK report. Metadata preserves:

```js
descriptor.metadata.samplingRate;
// { source: 'native-session-integer', reportedHz, descriptorHz }
descriptor.metadata.description.sampling_rate; // original static SDK value
```

The instance API rounds fractional rates to an integer. This is a nominal
rate, not an exact hardware sampling-clock measurement. Original SDK timestamp
arrays remain unchanged; no precise device-time origin or UTC synchronization
is invented. Model binding checks the rate provenance before projecting rows.

## BrainFlow ABI compatibility

The C ABI changed in 5.22 despite the same major version. Calling its new
`get_board_descr` with the old argument list is unsafe. The native loader now
reads the version first and chooses the header-audited signature:

| SDK family | Board-description signature | Session rate |
| --- | --- | --- |
| 5.19–5.21 | Four arguments | Original static descriptor |
| 5.22–5.23 | Five arguments, including actual response-buffer size | Integer instance readback after prepare |

Unaudited major/minor versions fail before description/preparation rather than
guessing an ABI. The profile enforces its 5.23 minimum before board-description or device
preparation. The existing 5.19 test SDK remains installed separately; replacing
it was unnecessary. Actual Windows 5.19 and 5.23 native tests pass. Other
platform binaries and physical Shimmer firmware still need acceptance.

## Playback, native tools and sharing

For synthetic/recorded testing, set `playback: true` and
`params: { file: absoluteNativeTsv }`. The profile chooses native playback board
−3 with master board 68; it does not masquerade as live serial hardware. SDK
playback timestamp regeneration follows the native default.

`sensor.api.connection()` retains typed native reads, ready descriptors, marker
insertion and close. `sensor.api.profile()` returns exact validated metric/
preset/row/rate bindings. `sensor.command('describe', undefined)` and the native
marker command use existing server request/response contracts. See
[BRAINFLOW-PROFILES.md](../../../docs/eeg/BRAINFLOW-PROFILES.md), [BRIDGES.md](../../../docs/api/BRIDGES.md) and
[SERVER.md](../../../docs/api/SERVER.md) for native process ownership, optional DSP, leases,
binary HTTP/socket delivery and host authorization.

Normal getter/iterator completion leaves the owned session alive. Disconnect,
abort or native lease expiry stops/releases it. Native loss counts remain null;
capacity and SDK-generated counters cannot prove loss-free sensor capture.

## Other Shimmer routes under review

| Device/link | Public route identified | health-codec status |
| --- | --- | --- |
| Shimmer3 RN42/RN4678 Classic SPP | BrainFlow 5.23 / OS serial | Implemented SDK profile; physical/firmware acceptance pending |
| Shimmer3 direct browser SPP | Official browser SDK over Web Serial | SDK adapter implemented; real SDK loopback/type checks; physical/platform acceptance pending |
| Shimmer3 RN4678 BLE | Model/radio-specific transparent UART | Vendor SDK itself requires injected transport; no assumed BLE coverage |
| Shimmer3R BLE / Classic SPP | Official browser SDK; distinct hardware/channel tables | SDK adapter implemented separately from the native driver; real SDK loopback/type checks; physical/platform acceptance pending |
| USB-C / wired docks / SmartDock | Separate dock command protocols | Not streaming LiteProtocol; integration pending |
| Verisense IMU / Pulse+ | Separate BLE/USB APIs and packet formats | Integration pending; no Shimmer3 parser reuse |

The browser SDK distinguishes raw/calibrated fields, CRC state, valid versus
invalid timestamp fields, trusted versus guessed channel widths and different
Shimmer3/3R inquiry layouts. The direct adapter preserves these distinctions.
Its platform availability and vendor hardware-validation notes remain separate
from tested health-codec coverage.

## Validation and references

Six profile/selector/raw/rate tests and four ABI/version/buffer tests pass.
Three new actual native checks cover current-SDK synthetic acquisition,
5.19/5.23 pre-prepare version gates, and Shimmer model playback. Existing native
BrainFlow profiles and LSL formats were regression-tested. Strict consumer
types enforce the serial selector, SDK-native metric set and explicit playback.
No physical Shimmer, vendor browser/radio session or clinical acceptance was
tested. [Machine-readable inventory](../../../evidence/coverage/shimmer-coverage.json) records sources,
native descriptor, SDK digests and remaining routes.

Primary references: [released native driver](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/shimmer/shimmer3.cpp),
[BrainFlow supported boards](https://brainflow.readthedocs.io/en/stable/SupportedBoards.html#shimmer),
[official 5.23 release](https://github.com/brainflow-dev/brainflow/releases/tag/5.23.0),
[5.22 metadata ABI header](https://github.com/brainflow-dev/brainflow/blob/5.22.0/src/board_controller/inc/board_info_getter.h),
and [Shimmer's browser SDK](https://github.com/ShimmerResearch/shimmer-web-sdk).
