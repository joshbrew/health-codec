# Bangle.js

<!-- generated overview -->

[Driver directory](../README.md#watches-and-rings) · [Guide](../../../docs/wearables/BANGLE.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Bangle.js foreground app → BLE UART batches**

Companion, timestamps and credited transport implemented. Real watch/firmware acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### Live Bluetooth · `bangleDevice`

#### Setup

**Bluetooth** · Use Web Bluetooth on HTTPS or localhost from a button, or inject a compatible adapter.

Use the signed-in wearer’s ID for `targetUserId`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bangleDevice } from 'health-codec/api/local/banglejs';

const sensor = bangleDevice();
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {
    targetUserId,
    connectionId: crypto.randomUUID(),
  });

  const result = await device.getPpg();

  if (result.status === 'ok') {
    console.log(result.data.ppg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `bangleDevice` |
| --- | --- |
| Read once | `getPpg()`, `getHeartRate()`, `getAccelerometer()`, `getMagnetometer()`, `getPressure()` |
| Stream names | `ppg`, `heartRate`, `accelerometer`, `magnetometer`, `pressure` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `ping`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `ppg`, `heartRate`, `accelerometer`, `magnetometer`, `pressure` | `channels`, `timestampsMs`, `sequence`, `clockId`, `receivedTimeMs` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ppg', (data) => {
  console.log(data?.channels, data?.timestampsMs);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**ppg** · The watch supplies timestamps in milliseconds. Each channel keeps its own key, unit and values. Start a separate recording for a different sensor or clock.

~~~js
const recording = device.record('ppg', {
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
  for await (const reading of device.stream('ppg')) {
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
const live = device.subscribe('ppg', {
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Integration ID: `banglejs`. [Full guide](../../../docs/wearables/BANGLE.md). [Machine-readable routes](integration.json).

| Protocol / route | Status | Implementation | Public import |
| --- | --- | --- | --- |
| bluetooth | implemented | [bluetooth.ts](bluetooth/bluetooth.ts), [client.ts](bluetooth/client.ts), [index.ts](bluetooth/index.ts), [protocol.ts](bluetooth/protocol.ts), [device.ts](device.ts) | `health-codec/local/bangle` |

Common handles: [bangleDevice](device.ts) (`health-codec/api/local/banglejs`). The native tools property is `.api`; common getters/streams remain on the handle.

Imports remain inert. Real account access, hardware support and validation limits are documented in the guide. Source clocks, native units and missing values remain explicit.

<!-- generated driver guide -->

## Local Bangle.js acquisition

`health-codec/local/bangle` is an independent client for the included foreground watch companion, `watch/healthcodec.app.js`. It uses the watch's existing Nordic UART service, with no runtime dependency on device-decoder, graphscript or a BLE package. The browser path uses Web Bluetooth; a `BangleTransport` can be injected for another runtime, but native/Node BLE transports are not bundled yet.

This increment implements the client, wire protocol, watch app, timing conversion and development example. Tests run the **actual companion source** on synthetic Node/browser platforms. Physical watch compatibility, Espruino execution, radio throughput and battery use still need validation. A Node/browser platform simulation is not a Bangle firmware emulator.

## Watch setup

Install `watch/healthcodec.app.js` and `watch/healthcodec.info` as files with those exact names in your watch's Storage, using the official [Espruino Web IDE](https://www.espruino.com/ide/) or your existing app-development workflow. Both are plain, reviewable source files. The info file supplies the launcher entry; no icon or boot/background app is installed. This package does not automatically upload or execute watch code. Back up any files with the same names before a manual replacement.

Launch **health-codec** from the watch launcher, close the IDE's Bluetooth connection, then connect from your host app. The companion owns the UART input while foregrounded and routes the programming console to the watch's Terminal. On app exit it restores the previous console device with automatic routing enabled. It does not retain a previous forced-console policy. Back/exit stops collection. Other central connections, such as an IDE or phone companion, must release this single GATT session before a browser connects.

Connecting performs a hello only. Sensors start after an explicit `start`. No sensor rate, HRM interval, clock, advertising service, calibration or global power-saving option is changed. The companion's power claims use the `health-codec` app ID, so releasing them does not intentionally remove another app's sensor request. Accelerometer events use the watch's existing polling/power policy; their rate can change while the watch is stationary.

The wrapper uses the documented modern `Bangle.setUI`, `E.getConsole`, `E.setConsole`, typed-array and sensor-event APIs. It accepts `BANGLEJS` and `BANGLEJS2` board identifiers; exact firmware compatibility remains to be established on devices. Raw `HRM-raw` PPG is conservatively advertised only for Bangle.js 2. The first-generation board can expose supported estimates/motion sensors without claiming raw PPG coverage.

## Direct JavaScript API

```js
import { connectBangle } from 'health-codec/local/bangle';

// Run directly from a user's click handler for the browser chooser.
const watch = await connectBangle({
  targetUserId: authorizedParticipantId,
  connectionId: crypto.randomUUID(),
  async onBatch(batch) {
    // Consume/store locally with your own bounded retention policy.
    // Callback completion returns credit for the next data frame.
    await consumeLocally(batch);
  },
  onError: showError,
  onDisconnect: showDisconnect,
});
console.log(watch.capabilities); // board, firmware, streams, callback clock, lease
await watch.start(['ppg', 'accelerometer']); // choose from capabilities.streams
// Later: stop reports any samples still unsent in the watch's rings.
const { discardedSamples } = await watch.stop();
await watch.close();
```

`start` replaces the complete selection and requires an idle session. Stop before changing it. Selections are copied/validated, not inferred from a model name. Control commands are single-flight: concurrent calls reject with `BangleBusyError`. `stop` is idempotent when idle; `ping` is available explicitly. `activeStreams`, `closed` and `pendingBatches` are live getters. The host authorizes participant access; immutable source identity is routing metadata, not permission enforcement.

An injected `transport` provides a stable `deviceId`, optional `deviceName`, transport `kind`, `listen(data,disconnected)`, ordered asynchronous `write(bytes)` and `close()`. The client takes ownership and closes it on exit/failure. Web Bluetooth refuses already-connected GATT servers. It chunks commands to 20 bytes, preferring write-without-response when advertised and falling back to write-with-response. Arbitrary notification split/concatenation boundaries are supported.

## Sensor data and units

| Stream | Watch event | Preserved fields / units |
| --- | --- | --- |
| `ppg` | `HRM-raw` | `raw`, `filt`: counts; latest firmware `bpm`: BPM; `confidence`: % |
| `accelerometer` | `accel` | `x`, `y`, `z`: g |
| `magnetometer` | `mag` | `x/y/z`, `dx/dy/dz`: device units; `heading`: degrees |
| `pressure` | `pressure` | `temperature`: °C; `pressure`: hPa; `altitude`: metres |
| `heartRate` | `HRM` | `bpm`: BPM; `confidence`: % |

Magnetic counts are not relabeled as calibrated microtesla. Values retain floating-point fractions and signed ranges; the new wire protocol uses float64 for timestamps and values, avoiding the earlier integer scaling/truncation. Missing/nonfinite sensor fields become NaN with `invalidValues` counted. No missing value is replaced with zero. Heading/estimates can be unavailable even when raw axes/PPG are present.

The firmware-filtered PPG channel is not raw ADC data. Repeated BPM in raw PPG callbacks is the latest estimate, not a new beat event. Neither BPM differences nor inferred `60000/bpm` intervals are reported as HRV or measured RR. RR extraction, signal-quality metrics, calibrated magnetic units, GPS, steps and historical watch records remain separate work.

Each owned `BangleBatch` contains `source`, `stream`, watch-wide transmitted batch `sequence`, per-stream `sampleSequence`, Float64Array `timestampsMs`, per-channel Float64Arrays, `clockId`, host `receivedTimeMs` and `invalidValues`. The watch stamps **JS callback receipt time** using `getTime()`, relative to this foreground app launch. These are not hardware sample timestamps, synchronized time, or assumed Unix time. Clock regression, counter gaps or corrupted frames stop acquisition; irregular time spacing remains visible and no missing samples are interpolated. Client sequence checks verify this protocol's counters, not every event generated inside firmware or every radio packet.

## Optional waveform processing

Raw event batches are intentionally separate from uniformly sampled `SignalBlock`s. Choose a rate, a tolerance of at most half a sample interval, a per-stream output sequence and explicit waveform channels:

```js
import { bangleBatchToSignalBlock } from 'health-codec/local/bangle';

// Only if this batch actually matches the chosen timing:
const block = bangleBatchToSignalBlock(batch, {
  sequence: nextPpgBlockSequence++,
  sampleRateHz: 25,
  toleranceMs: 1,
  channels: ['raw'],
});
const processed = await dsp.process(block, { transfer: true });
```

The converter requires at least two samples, verifies every timestamp against that nominal grid, copies selected channels, and retains an owned copy of the original timestamps/counters in `block.bangle`. It never changes sample values to fill gaps. It rejects BPM, confidence, heading and environment fields as waveform channels. Do not increment your output sequence for a failed conversion. A new start has a distinct clock identity, resetting DSP state; source and timing gaps remain visible to the existing processor. Filtering still changes timing/morphology and is not clinical validation.

## Flow control, limits and cleanup

One watch data frame can be outstanding. The host returns its credit only after `onBatch` settles. The watch retains a fixed **32-sample ring per selected stream**, allocating only enabled streams; partial batches flush about every 300 ms when credit is available. A round-robin scan gives other ready streams a turn. Frames are at most 256 bytes; host framing uses one fixed 256-byte buffer. A 512-byte CRC lookup table reduces interpreted per-byte work on the watch. Data frames are binary; JSON is limited to small control responses. No per-sample worker messages or JSON sample arrays are used.

The host holds one batch awaiting/in consumer delivery and at most two in-progress/queued command writes. A completed batch can remain referenced while its credit write finishes and a next frame arrives. Control lines are at most 128 ASCII bytes. CRC-16/CCITT-FALSE covers header/payload, with explicit protocol version, length, stream, session and counters. Startup console noise has a finite 1024-byte budget. CRC is corruption detection, not authentication or encryption; no new BLE pairing/security settings are configured.

Slow consumers cannot backpressure sensor hardware forever. Ring overflow, invalid credit, sequence/clock error, failed write or malformed data stops acquisition and reports a fault rather than dropping data and continuing. Disconnect releases sensor requests and timers. If a sensor release throws, the companion attempts the other claims, reports failure, and retains the failed claim for another release attempt on disconnect/exit. Device-side sensor API failures still require device investigation.

`stop()` ends collection and reports unsent tail samples discarded from watch rings; it is not a lossless drain/checkpoint operation. It may return while host consumer work is finishing. A recording host must track completion of its own consumer/storage promises. `close()` drops local pending delivery, cancels protocol work and closes the owned transport; it does not cancel an already-running application callback. Explicitly close your DSP worker when finished.

While active and the consumer is responsive, a two-second heartbeat renews a five-second host lease; accepted control/credit traffic also renews it. Heartbeats pause during consumer/credit delivery, allowing the lease to expire on a stall. The watch has one active 100 ms housekeeping timer, removed when idle. These are session-liveness mechanisms, not sensor/cloud polling. No idle heartbeat or hidden account/background scheduler runs. Default GATT/control timeout is three seconds (configurable 1–60,000 ms); a larger timeout does not extend the fixed watch lease. If the host vanishes, callbacks stall or a browser suspends, the lease or buffers stop collection. As with any JS timer, cleanup runs when the runtime can service it. User-paced choosers can be aborted; the browser's chooser UI may remain open.

Commands are allowlisted `//HC1 {...}` comment lines. Without the companion they are inert REPL comments, not uploaded programs. The companion parses JSON data only; no eval, function serialization, reset, flash write, global sensor-rate command or arbitrary watch function call is exposed. The host correlates control IDs/session and closes on ambiguity/timeouts instead of retrying late responses.

## Validation and example

The Bangle increment passed a **140-test JavaScript suite**, including 38 Bangle protocol, actual-source watch lifecycle, fake-GATT and end-to-end client tests, plus a new real Node processing-worker test preserving original callback metadata. See `../../docs/device-api-progress.json` for the current overall count. Cases cover every frame split point, CRC's independent standard check value, all five sensors, fractional/missing values, timing rejection, credit races/overflow, finite buffers, lease expiry, power ownership, console restoration, command bounds and abort/late cleanup. The strict ESM/declaration build has zero runtime dependencies. These are synthetic platform tests, not firmware/hardware tests.

Open `examples/bangle.html` through the local server. It supports manual watch selection/start/stop, timestamped readings, optional explicit timing checks and a separate replay that runs this exact companion source on a synthetic browser platform. The verified replay delivered 375 PPG/motion samples in 100 batches, processed 50 PPG blocks in an actual module worker, reported zero invalid values/timing rejections/DSP gaps, and stopped with zero unsent tail samples. Its **uplot-webgpu** chart uses actual event timestamps and keeps at most 200 PPG points. Charting remains an example-only dependency.

## References reviewed

Reviewed the user-provided `bangle_server/frontend/scripts/bangle.js`, `banglejs_server_test/frontend/scripts/bangle.js`, and sensor routes in `bangle_server/frontend/scripts/streamclient.ts`. Both old Bangle files have SHA-256 `7a9be1cabe61789a26d43db374667ac9ee5efcd51d10f68b1b6433b7fe0810ae`. The new code is independent and intentionally uses a different, versioned protocol; old device-decoder packets are not accepted automatically.

Primary platform references: [Bangle sensor APIs](https://www.espruino.com/ReferenceBANGLEJS), [Nordic UART](https://www.espruino.com/BLE%20UART), [notification behavior](https://www.espruino.com/BLE%20Notifications). Sensor availability and precise callback semantics should be checked against the target firmware. This private package has not been published or installed on a physical watch during this increment.
