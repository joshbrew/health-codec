# Application examples

[Connect a device](../docs/start/QUICKSTART.md) · [Find a driver](../src/integrations/README.md) · [Check backend requirements](../docs/start/BACKENDS.md)

## Try it offline

Run these from `packages/health-codec` with Node.js 22.18 or newer. The examples use the built package, synthetic data and no credentials.

| Run | What you should see |
| --- | --- |
| [`node examples/apps/get-batches.mjs`](apps/get-batches.mjs) | Two simulated devices deliver separate EEG and heart rate batches. Each call picks up at the next unread sample. |
| [`node examples/apps/replay-eeg.mjs`](apps/replay-eeg.mjs) | Eight EEG samples from an EDF file arrive in batches of 3, 3 and 2. |
| [`node examples/apps/compare-signals.mjs`](apps/compare-signals.mjs) | Three optical readings and two motion readings fall in the same 30 ms window. |
| [`node examples/apps/sleep-report.mjs`](apps/sleep-report.mjs) | A simulated Oura response reports 7.5 hours. The request stays local. |

## Choose a reading or recording example

Start with **Setup** on the driver page. Use the next block to connect and read once. To try a subscription or recording, replace the read inside `try` with that example. Keep the cleanup in `finally`.

| Goal | Example | What to check |
| --- | --- | --- |
| Show live heart rate | [Bluetooth strap](../src/integrations/bluetooth-standard/README.md#subscribe-to-readings) | One notification may include multiple RR intervals. |
| Collect 100 samples per channel | [LSL](../src/integrations/lsl/README.md#record-numeric-samples-in-batches) | The source uses seconds. Recorded batches use milliseconds. |
| Select one electrode from a packet | [Muse](../src/integrations/muse/README.md#record-numeric-samples-in-batches) | Check the preset, electrode name and packet sequence. |
| Use the watch clock | [Wear OS](../src/integrations/wear-os/README.md#record-numeric-samples-in-batches) | Preserve integer timestamps until you subtract the clock origin. |
| Replay motion, pulse and beat intervals | [Empatica E4](../src/integrations/empatica/README.md#record-numeric-samples-in-batches) | Separate XYZ triplets and keep each beat’s own time. |
| Save complete messages | [MetaWear](../src/integrations/metawear/README.md#record-complete-readings) | One message can carry many samples. Supply your own storage function. |
| Listen for device events | [NeuroSky](../src/integrations/neurosky/README.md#handle-events-and-stops) | The telemetry feed is separate from reader errors and stops. |
| Save cloud history | [Oura](../src/integrations/oura/README.md#save-up-to-two-sleep-pages) | Write the first page before following its token. |
| Track changes from the phone | [HealthKit](../src/integrations/apple-health/README.md#save-a-page-of-changes) | Apply updates and deletions before advancing the cursor. |

## What changes when you switch devices?

| Step | Shared code | Driver or app choice |
| --- | --- | --- |
| Register | `createHealthApi({ sensor })` | Import a factory and choose channels, transport or client. The name `sensor` is yours. |
| Connect | `await health.start('sensor', setup)` | A browser asks for a device, a file reader opens input, or a server supplies an authorized client. |
| Check available readings | `device.capabilities()` | Check `read`, `stream` and `commands`. Mappings and model support vary. |
| Read once | `await device.getSleep(query)` | The query, units, stages and pagination depend on the provider. Check `result.status` first. |
| Listen | `device.subscribe('eeg', onData)` | Your callback receives the decoded packet. Its second argument includes `raw`. |
| Collect samples | `device.record('eeg', { batchSize: 100, onBatch })` | Supply [a selector](../docs/api/RECORDING.md#choose-what-to-record) for custom packet layouts. |
| Use a native feature | Local `device.api` or a registered `device.command(...)` | Native methods and SDK objects stay on the host. Only exposed commands cross the remote API. |
| Finish | `await health.close()` | Stop any active reader first. Save data you need beyond the rolling window. |

## One EEG recorder, three inputs

[The shared recorder](apps/record-eeg.mjs) starts a device, collects samples and closes the session. Choose one input module. Keep it beside `record-eeg.mjs` when copying into your app.

| Input | Set up once | What stays specific |
| --- | --- | --- |
| [EDF file](apps/replay-eeg.mjs) | Core only | Match the signal index and label to the file header. The example uses digital counts. |
| [LSL inlet](apps/lsl-eeg.mjs) | Core, Node add-on, [liblsl setup](../docs/start/RECIPES.md#native-lsl-inlet) | Select the UID of one numeric EEG stream. Timestamp correction is an explicit choice. |
| [BrainFlow board](apps/brainflow-eeg.mjs) | Core, Node add-on, [BoardController setup](../docs/start/RECIPES.md#native-brainflow-board) | Supply the board ID, connection parameters and verified EEG row keys for preset 0. |

Both live modules export `listenToEeg`. Pass the settings from the selected driver guide and your own callback. The native reader can pull 128 samples at a time while your app receives 100 per channel. Return `false` to finish or abort the signal to cancel a pending read.

```js
import { listenToEeg } from './lsl-eeg.mjs';

const stats = await listenToEeg({
  ...connectionSettings,
  signal: controller.signal,

  onBatch(batch) {
    console.log(batch.timestampsMs, batch.channels);
    if (batch.missed) console.warn('Missed samples', batch.missed);
  },
});
```

## More applications

| Build | Start here | Supply |
| --- | --- | --- |
| Live heart-rate display | [Browser callback](apps/live-heart-rate.mjs) | Call `watchHeartRate(userId, showBpm)` from Connect. Keep the returned handle for Stop and check `await live.done`. |
| PPG on a phone | [Capacitor Bluetooth](../docs/start/RECIPES.md#capacitor-bluetooth-on-a-phone) | Native permissions, adapter and profile |
| USB EEG viewer | [Serial worker](../docs/start/RECIPES.md#usb-serial-with-worker-decoding) | Port, board profile and start policy |
| Browser reading a lab computer | [Binary gateway](../docs/start/RECIPES.md#browser-binary-gateway-to-lsl-or-brainflow) | Authorized host, stream ID and token |
| Share selected devices with another app | [HTTP or WebSocket server](../docs/start/RECIPES.md#worker-hosted-http-or-websocket-api) | Device registry and per-user access policy |
| Watch data dashboard | [Zepp and Google Sheets](../docs/start/RECIPES.md#zepp-watch-to-google-drive-and-sheets) | Sheet, account access and sync state |
| Account sync | [OAuth and polling](../docs/start/RECIPES.md#cloud-oauth-refresh-polling-and-reads) | Provider, secure credential storage and scheduling |
| Clinic records viewer | [FHIR](../docs/start/RECIPES.md#clinic-or-hospital-fhir-records) | Authorized server, patient and record mapping |

For each driver's imports and setup arguments, open its page in the [driver directory](../src/integrations/README.md).
