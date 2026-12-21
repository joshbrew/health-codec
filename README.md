<h1 align="center">health-codec</h1>

<p align="center">
  Stream live sensor data, read recordings and connect health accounts<br>
  through one JavaScript and TypeScript API.
</p>

<p align="center">
  <a href="packages/health-codec/src/integrations/README.md"><strong>Find a driver</strong></a> &nbsp;·&nbsp;
  <a href="packages/health-codec/docs/start/QUICKSTART.md"><strong>Quick start</strong></a> &nbsp;·&nbsp;
  <a href="packages/health-codec/examples/README.md">Application examples</a> &nbsp;·&nbsp;
  <a href="packages/health-codec/docs/api/API.md">API reference</a> &nbsp;·&nbsp;
  <a href="packages/health-codec/docs/README.md">All guides</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;·&nbsp;
  <a href="packages/README.md">Packages</a> &nbsp;·&nbsp;
  <a href="#get-involved">Get involved</a>
</p>

<p align="center">
  <a href="packages/health-codec/docs/start/RECIPES.md#browser-bluetooth-heart-rate-strap"><img src="packages/health-codec/assets/icons/bluetooth.svg" width="30" alt="Bluetooth heart-rate strap"></a> &nbsp;
  <a href="packages/health-codec/docs/start/RECIPES.md#usb-serial-with-worker-decoding"><img src="packages/health-codec/assets/icons/serial.svg" width="30" alt="USB serial"></a> &nbsp;
  <a href="packages/health-codec/docs/start/RECIPES.md#native-brainflow-board"><img src="packages/health-codec/assets/icons/brainflow.svg" width="30" alt="BrainFlow"></a> &nbsp;
  <a href="packages/health-codec/docs/start/RECIPES.md#native-lsl-inlet"><img src="packages/health-codec/assets/icons/lsl.svg" width="30" alt="Lab Streaming Layer"></a> &nbsp;
  <a href="packages/health-codec/docs/start/RECIPES.md#cloud-oauth-refresh-polling-and-reads"><img src="packages/health-codec/assets/icons/google-health-cloud.svg" width="30" alt="Cloud accounts"></a> &nbsp;
  <a href="packages/health-codec/docs/start/RECIPES.md#recording-workers-and-finite-playback"><img src="packages/health-codec/assets/icons/recording-files.svg" width="30" alt="Recording playback"></a> &nbsp;
  <a href="packages/health-codec/docs/start/RECIPES.md#filters-processing-workers-and-charting"><img src="packages/health-codec/assets/icons/gpu-chart.svg" width="30" alt="Filters and charts"></a>
</p>

**First run** · [Read three heart rate samples offline](packages/health-codec/docs/start/QUICKSTART.md) with [Node.js](https://nodejs.org/en/download). For hardware, open a driver to find the install command, external resources and examples.

## Drivers

Browse **200 entries** across device families, protocols, file formats and services. **194** have code you can import. The other **6** document access requirements. Check the [support table](packages/health-codec/docs/reference/SUPPORT.md) for hardware tests, simulated results and known limits.

| Area | Browse |
| --- | --- |
| Wearables | [Watches and rings](packages/health-codec/src/integrations/README.md#watches-and-rings) · [Health records and fitness services](packages/health-codec/src/integrations/README.md#health-records-and-fitness-services) |
| Sensors | [Bluetooth and boards](packages/health-codec/src/integrations/README.md#bluetooth-and-sensor-boards) · [Home health and sleep](packages/health-codec/src/integrations/README.md#home-health-and-sleep) · [Environment](packages/health-codec/src/integrations/README.md#environment-and-home-automation) |
| Research | [EEG](packages/health-codec/src/integrations/README.md#eeg-and-brain-interfaces) · [Biofeedback and EMG](packages/health-codec/src/integrations/README.md#biosignals-and-biofeedback) · [Optical and NIRS](packages/health-codec/src/integrations/README.md#optical-sensors-and-nirs) |
| Motion | [Gaze and motion](packages/health-codec/src/integrations/README.md#gaze-and-motion) · [Haptics and input devices](packages/health-codec/src/integrations/README.md#haptics-and-input-devices) |
| Medical systems | [Clinical and laboratory](packages/health-codec/src/integrations/README.md#clinical-and-laboratory) · [Imaging and ultrasound](packages/health-codec/src/integrations/README.md#imaging-and-ultrasound) |
| Data | [Streams and recordings](packages/health-codec/src/integrations/README.md#streams-and-recordings) · [LSL](packages/health-codec/src/integrations/lsl/README.md) · [BrainFlow](packages/health-codec/src/integrations/brainflow/README.md) · [Signal processing](packages/dynamic-signal-filter/README.md) |

## How it works

Import just the drivers you need and give each one a name. Your app uses the same [device API](packages/health-codec/docs/api/DEVICE-ACCESS.md) to start a driver and ask for readings. Each driver handles its own setup, from picking a Bluetooth device to signing in to a cloud account.

See [one EEG recorder with three different inputs](packages/health-codec/examples/README.md#one-eeg-recorder-three-inputs) or [run the offline examples](packages/health-codec/examples/README.md#try-it-offline).

### Show live heart rate

In a browser with [Web Bluetooth](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API), call `connectStrap(userId)` from a Connect button. The browser asks you to choose a strap.

```js
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

const health = createHealthApi({ strap: heartRateDevice() });

async function connectStrap(targetUserId) {
  return health.start('strap', {
    targetUserId,
    connectionId: crypto.randomUUID(),
  });
}
```

Pass a function to `subscribe`. It runs each time the strap sends a reading.

```js
const strap = await connectStrap(userId);

const live = strap.subscribe('heartRate', (measurement) => {
  console.log(measurement.hr, 'beats per minute');
});
```

When the user clicks Stop, call `await live.stop()` and then `await health.close()`.
For a single reading, use `await strap.getHeartRate()` in place of the subscription.

### Collect samples in batches

On a connected EEG board, wait for 100 samples per channel. Each call picks up where the previous one stopped.

```js
const recording = board.record('eeg');

try {
  const batch = await recording.getBatch(100);
  if (batch) console.log(batch.timestampsMs, batch.channels);
} finally {
  await recording.stop();
}
```

To [collect batches from multiple devices](packages/health-codec/docs/api/RECORDING.md#wait-for-a-batch), start one recording per signal. For automatic updates, use a callback instead.

```js
const recording = board.record('eeg', {
  batchSize: 100,

  onBatch(batch) {
    console.log(batch.timestampsMs, batch.channels);
  },
});
```

Call `await recording.stop()` to receive the last partial batch. See how to [handle errors](packages/health-codec/docs/api/RECORDING.md#handle-errors-and-stops), [set the history size](packages/health-codec/docs/api/RECORDING.md#collect-samples-in-batches) or [choose channels and timestamps](packages/health-codec/docs/api/RECORDING.md#choose-what-to-record). The driver's own methods stay available through `.api`.

### Core and optional packages

| Package | What it does |
| --- | --- |
| [Core](packages/health-codec/README.md) (`health-codec`) | Runs in browsers and Node.js. Provides the shared API, decodes readings, reads files, filters signals and talks to cloud services. Supported browsers can also connect over Bluetooth or serial. |
| [Node add-on](packages/health-codec-node/README.md) (`health-codec-node`) | Lets a computer use native libraries like LSL and BrainFlow, receive TCP or UDP data, and share readings with other apps over HTTP or WebSocket. |
| [Phone and watch packages](packages/README.md) | Connect to mobile Bluetooth through Capacitor, read HealthKit or Health Connect, or collect data on Wear OS and Zepp watches. |

A [Bluetooth strap](packages/health-codec/docs/start/RECIPES.md#browser-bluetooth-heart-rate-strap) can send readings straight to a browser running Core. For [EEG over LSL](packages/health-codec/docs/start/RECIPES.md#native-lsl-inlet), the computer receiving the EEG runs Core, the Node add-on and liblsl. It can [forward the stream](packages/health-codec/docs/start/RECIPES.md#browser-binary-gateway-to-lsl-or-brainflow) to a browser that only needs Core.

## Development

[Build and verify](CONTRIBUTING.md) · [Device API](packages/health-codec/docs/api/DEVICE-ACCESS.md) · [Typed methods](packages/health-codec/docs/reference/DEVICE-ACCESS-COVERAGE.md) · [Optional backends](packages/health-codec/docs/start/BACKENDS.md) · [Server and workers](packages/health-codec/docs/api/SERVER.md) · [Catalog JSON](packages/health-codec/integration-catalog.json)

## Get involved

**Have a device you can test?** We'd love to hear how it works. Even a quick report that a particular model connects, streams and reconnects helps the next person choosing hardware.

- **Test a driver.** Open an issue with the model, firmware, operating system, connection method and what happened. Leave out personal readings and credentials.
- **Share a working example.** A short script that reads one sensor or opens one recording makes a useful recipe.
- **Add or improve a driver.** Start with the [contributor guide](CONTRIBUTING.md#add-or-edit-a-driver) and send a pull request.

If you're building something with health-codec, tell us what you're working on and where you'd like to collaborate.
