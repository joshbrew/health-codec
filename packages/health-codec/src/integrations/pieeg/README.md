# PiEEG

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/PIEEG.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**PiEEG → versioned BrainFlow**

Actual SDK playback and typed channel bindings checked. Pi platform, native runtime and physical acquisition acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Set up and read once

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Match the exact board model below. Supply the BoardController path, source identity and the connection settings for that model. Include `source`, `libraryPath` in `setup` (`BrainFlowProfileSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = brainFlowProfileDevice('pieeg');
const health = createHealthApi({ sensor });

try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

| While connected | `brainFlowProfileDevice` |
| --- | --- |
| Read once | `getEeg()` |
| Stream names | `eeg` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

The callback stops after ten readings. To stop earlier, have your Stop button call `await live.stop()`.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To receive batches of 100 samples for up to ten seconds, use this version with numeric data.

~~~js
const recording = device.record('eeg', {
  batchSize: 100,
  onBatch(batch) {
    console.log(batch);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
} finally {
  clearTimeout(timer);
}
~~~

Request `describe` through the shared command API.

~~~js
const response = await device.command('describe');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

[integration.json](integration.json) records the native protocol source and common factory. [Detailed data/access guide](../../../docs/eeg/PIEEG.md) documents complete native rows,selector/platform requirements,SDK transformations and remaining physical/control/wire gates.

Model-specific definitions live in the optional Node package's matching folder. Shared native acquisition/ownership stays in the existing coordinator;no SDK binary or vendor JavaScript runtime is bundled.

<!-- generated driver guide -->

## PiEEG native SDK profile

`brainFlowProfileDevice('pieeg')` uses the existing isolated BoardController
host for board56 and its eight native EEG rows. This is the SDK's transformed
matrix route; **it does not provide the original signed ADC samples**.

```js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = createHealthApi({
  sensor: brainFlowProfileDevice('pieeg'),
}).device('sensor');

try {
  await sensor.start({
    libraryPath,
    source,
    params: { serial_port: '/dev/spidev0.0' },
  });
  const result = await sensor.getEeg();
  if (result.status === 'ok')
    consumeNativeSdkValues(result.data.eeg, result.raw);
} finally {
  await sensor.disconnect();
}
```

The new profile is audited against and requires native SDK5.23. Its
`serial_port` parameter is the native driver's **SPI device path**, not a UART.
It is required explicitly in both runtime validation and model-specific setup
types; discovery cannot replace it. The profile owns board/preset selection.
Playback instead requires `playback:true` and an explicit native file.

## Platform and exact access

The live driver requires a compatible Linux/Raspberry Pi build compiled with
`USE_PERIPHERY`, accessible SPI and GPIO, correct board wiring/configuration,
and host permissions. The pinned implementation opens the selected SPI path
in mode1,1MHz,MSB-first,8-bit transfers and GPIO `/dev/gpiochip0`, line26,
falling-edge input. Startup writes ADC configuration. These are real hardware
resources, so use an exclusively owned board. No host permission/root grant,
SPI enablement, GPIO remapping or electrical setup is silently performed.
Builds without the periphery backend reject live access; Windows playback
does not establish Windows live support or support for every Pi generation.

## SDK transformation limit

The static descriptor exposes eight EEG rows at250Hz, within an11-row matrix
including software counter, SDK host timestamp and marker. The actual pinned
driver reads27 SPI bytes on a GPIO event. It assembles each24-bit sample into
an **unsigned** value, applies its existing conditional magnitude transform,
then multiplies by0.27. A conventional signed ADC conversion is not what this
implementation returns; the separate signed microvolt scale in the source is
unused. Health-codec preserves these SDK outputs without claiming that they
are original counts, signed microvolts or calibrated physical measurements.
Units therefore remain `unknown` by default.

For raw signed ADC fidelity, the independent [ADS1299 decoder](../../../docs/sensors/ADS1299.md) now
accepts original SPI transactions, with a common host-source adapter. A real
Linux SPI/GPIO capture bridge and physical calibration remain separate work.
Do not repair the missing sign from this SDK matrix or
reuse a generic serial/ADS decoder without verifying the exact board protocol.
The limitation is recorded in the [machine inventory](../../../evidence/coverage/medical-profiles-coverage.json)
so it cannot be mistaken for a physically validated raw electrical path.

The timestamp is host receive/event-processing time and the packet counter is
software-generated. GPIO/SPI failures are handled/logged inside the native
driver; native loss remains unknown. Full original SPI bytes and driver logs
are not exposed by this profile. No inferred ECG/EMG or calibration operations
are added. `.api.connection()` retains native matrix reads, descriptors,
software markers and cleanup; `.api.profile()` supplies checked row/rate
bindings. Existing [server](../../../docs/api/SERVER.md), deadlines, bounded rings and worker
processing remain shared.

Metadata, selectors, row/rate binding, types and actual SDK5.23 **synthetic
playback** passed. No real SPI/GPIO/ADC, signed conversion, Raspberry Pi build,
firmware or calibration acceptance has been performed. Source:
[pinned driver](https://github.com/brainflow-dev/brainflow/blob/5.23.0/src/board_controller/pieeg/pieeg_board.cpp).
