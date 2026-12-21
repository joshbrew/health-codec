# Read and record a stream

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](API.md)

<details>
<summary>On this page</summary>

- [Connect a device](#connect-a-device)
- [Show each reading](#show-each-reading)
- [Handle errors and stops](#handle-errors-and-stops)
- [Wait for a batch](#wait-for-a-batch)
- [Collect samples in batches](#collect-samples-in-batches)
- [Read without opening another device stream](#read-without-opening-another-device-stream)
- [Choose what to record](#choose-what-to-record)
- [Compare signals with different sample rates](#compare-signals-with-different-sample-rates)
- [Stop and check the result](#stop-and-check-the-result)
- [Estimate memory](#estimate-memory)

</details>
<!-- end guide navigation -->

Use `subscribe` to show a number as each reading arrives. Use `record` to keep recent samples in memory. To keep them after the app closes, save the batches to your own file or database.

[Try the offline example](../../examples/README.md#try-it-offline) · [Connect a strap](#connect-a-device) · [Stop recording](#stop-and-check-the-result)

| What you need | Use |
| --- | --- |
| Show each update or handle an event | [subscribe](#show-each-reading) |
| Wait for the next group of samples | [await recording.getBatch()](#wait-for-a-batch) |
| A callback every 100 samples, a chart, or a rolling history | [record](#collect-samples-in-batches) |
| Your own read loop and driver options | [stream](API.md#read-a-stream-yourself) |
| A specific field or a custom clock | [select](#choose-what-to-record) |
| Several signals with different timing | [One buffer per signal](#compare-signals-with-different-sample-rates) |

Use `device.capabilities().stream` locally or `(await device.capabilities()).stream` on a remote device.
This works with [local and remote devices](../start/RECIPES.md). A service that only offers
history queries still uses its getters. You can copy the results into a buffer yourself.

## Connect a device

Call this function from a Connect button in a browser with [Web Bluetooth](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API).
Pass the signed-in user's ID. Choose one subscription or recording example
at a time. Some drivers allow only one reader.

```js
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

const health = createHealthApi({ strap: heartRateDevice() });

async function connect(targetUserId) {
  return health.start('strap', {
    targetUserId,
    connectionId: crypto.randomUUID(),
  });
}
```

## Show each reading

Pass your function as the second argument. It receives each decoded measurement.

```js
const strap = await connect(userId);

const live = strap.subscribe('heartRate', (measurement) => {
  console.log(measurement.hr, 'beats per minute');
});
```

Already have a function? Use `const live = strap.subscribe('heartRate', showHeartRate)`.
Return `false` from the function to stop, or call `await live.stop()` from a Stop button.
The next read waits for your function to finish. When finished, close the connection with `await health.close()`.

## Handle errors and stops

Use the object form when you want separate handlers. The optional second
argument to your data callback gives you the source, receipt time and raw
payload. It works with either form of `subscribe`.

```js
const strap = await connect(userId);

const live = strap.subscribe('heartRate', {
  onData(measurement, reading) {
    console.log(measurement.hr, 'beats per minute');
    console.log(reading.raw.rrIntervalsMs, 'milliseconds between beats');
  },

  onError(error) {
    console.error(error);
  },

  onStop(result) {
    console.log('Subscription ended', result.reason);
  },
});
```

Use `subscribe` for text, events, 64-bit integers or packets you want to keep intact.

## Wait for a batch

Here `batchSize: 10` makes `getBatch()` wait for ten samples per channel. The next call starts
at the first unread sample. You can change the size each time.

```js
const strap = await connect(userId);
const recording = strap.record('heartRate', { batchSize: 10 });

try {
  const first = await recording.getBatch();
  const next = await recording.getBatch(5, { maxWaitMs: 2000 });

  for (const batch of [first, next]) {
    if (!batch) break;
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels[0].values);
  }
} finally {
  await recording.stop();
  await health.close();
}
```

### Collect samples from two devices

For two connected devices, start both recordings before waiting. Each one
keeps its own buffer, timestamps and sample rate.

```js
const eeg = board.record('eeg');
const pulse = strap.record('heartRate');

try {
  const [brain, heart] = await Promise.all([
    eeg.getBatch(250),
    pulse.getBatch(1),
  ]);

  if (brain && heart) console.log(brain.channels, heart.channels);
} finally {
  await Promise.all([eeg.stop(), pulse.stop()]);
}
```

[Run the two-device example offline](../../examples/apps/get-batches.mjs).
The slower device determines when both results are ready. To compare the
same time interval, [check their clocks and select a time window](#compare-signals-with-different-sample-rates).

- **Waiting.** `getBatch()` uses the recording's `batchSize` and `maxWaitMs`.
  The partial batch timer starts when a sample is available. To limit the
  entire wait, including silence, use `getBatch(10, { signal: AbortSignal.timeout(5000) })`.
  Cancellation rejects that call and keeps unread samples for the next one.
- **Stopping.** A file ending or a stop can leave a short batch. Keep calling
  until you receive `undefined`. If the stream failed, the next call after the
  remaining samples rejects with the error. Check `recording.done` for the final status.
- **Readers.** Await one call at a time on each recording. For independent
  readers, use `recording.batches(10)` or `onBatch`. They share the
  same memory buffer and track their own positions.
- **Data format.** Use [select](#choose-what-to-record) for device-specific
  numeric packets. Keep text, events and complete packets with `device.stream()`.

## Collect samples in batches

To keep recent readings in memory, call `const recording = strap.record('heartRate')`.
Read the latest ten whenever you need them with `recording.latest(10)`.

To have the recorder call your function automatically, set `batchSize` and
provide `onBatch`. This example also keeps the latest 300 readings in memory.

```js
const strap = await connect(userId);

const recording = strap.record('heartRate', {
  batchSize: 10,
  capacity: 300,

  onBatch(batch) {
    if (batch.missed) {
      console.warn('Samples overwritten before this read', batch.missed);
    }

    const bpm = batch.channels[0].values;
    console.log(batch.timestampsMs, bpm);
  },

  onError(error) {
    console.error(error);
  },
});
```

- **batchSize** sets how many samples per channel go to `getBatch()` or a callback. The
  default is 128, or the capacity if smaller. Three packets of 40 samples
  with a batch size of 100 leave 20 samples for the next batch.
- **capacity** sets how many samples per channel stay in memory. The default
  is 4,096. Choose enough for the largest packet and the slowest expected reader.
- **maxWaitMs** is optional. Set it to 1,000 to send a short batch after a
  second if more samples have yet to arrive. Stop also flushes the last batch.
- **onBatch** runs once per batch. Omit it if you only want to read on demand.

For an [LSL inlet](../start/RECIPES.md#native-lsl-inlet) or a
[BrainFlow board](../start/RECIPES.md#native-brainflow-board), use the same settings
on a configured numeric route. At 250 Hz this keeps eight seconds of EEG.

```js
const eeg = board.record('eeg', {
  batchSize: 100,
  capacity: 2000,

  async onBatch(batch) {
    await saveToFile(batch);
  },
});
```

Supply your own file writer. Recording alone keeps data in RAM. A pending
write lets acquisition continue, with one callback at a time. If the buffer
wraps, `batch.missed` reports how many samples this reader lost. It cannot
count data lost inside the device. Move expensive calculations to a worker.
For a remote device the buffer runs on the client. To reduce network traffic,
set the driver's packet size or record on the host.

## Read without opening another device stream

```js
const recent = recording.latest(30);
console.log(recent.count, recent.channels);

let cursor = 0;

function readNewSamples() {
  const batch = recording.read({ cursor, limit: 100 });
  cursor = batch.nextCursor;
  return batch;
}
```

Call `readNewSamples()` on each chart update. An arrival cursor includes
late readings even when they have an older timestamp. Save a separate cursor
for each reader. A filtered read advances past samples outside the window.

For a second reader that waits for data, use an async loop. Breaking the loop
ends that reader. The recording stays active.

```js
for await (const batch of recording.batches(20, { maxWaitMs: 2000 })) {
  console.log(batch.count, batch.nextCursor);
}
```

Snapshots own their arrays by default. To reuse a previous full batch, call
`recording.read({ cursor, limit: 100 }, previous)`. Only the first `count`
entries are valid. Reuse overwrites the previous arrays.

## Choose what to record

The recorder recognizes standard Bluetooth heart rate, numeric LSL and
BrainFlow batches, timed signal blocks, and EDF/BDF channels with a shared rate.
Bluetooth heart rate uses the host receipt time. Bridge timestamps arrive
in seconds and are stored in milliseconds. EDF uses each record's onset
and the signal's rate. Physical values keep their unit. Digital values use counts.

For other packet layouts, pass a synchronous `select(data, reading)`. Return
`undefined` to skip a packet. Keep the channel keys, order, units and clock
consistent. This example selects one channel from a file with mixed rates.

```js
const eeg = file.record('eeg', {
  select(record) {
    const channel = record.channels[0];
    if (!channel || record.onsetSeconds === null) return;

    return {
      clockId: record.clockId,
      startTimeMs: record.onsetSeconds * 1000,
      sampleRateHz: channel.signal.sampleRateHz,
      channels: [{ key: 'eeg', unit: 'count', values: channel.digital }],
    };
  },
});
```

A selector can also return one point such as
`{ clockId, timeMs, key, unit, value }` or a block with explicit
`timestampsMs`. Supply driver-specific stream options as the last argument
to `device.record(metric, settings, request)` or
`device.subscribe(metric, callbacks, request)`. The request follows
`device.stream(metric, request)`. Native methods remain on `device.api`.

## Compare signals with different sample rates

Use a separate buffer for each rate. If one packet carries two sensors,
split it in one `onData` callback. Here the optical sensor samples every
10 ms and the motion sensor reports irregularly on the same watch clock.

```js
import { createSampleBuffer, readHealthWindow } from 'health-codec/api';

const ppg = createSampleBuffer({ capacity: 500 });
const motion = createSampleBuffer({ capacity: 250 });

ppg.push({
  clockId: 'watch',
  startTimeMs: 0,
  sampleRateHz: 100,
  channels: [{ key: 'red', values: [8, 12, 15, 11] }],
});

motion.push({
  clockId: 'watch',
  timestampsMs: [5, 27],
  channels: [{ key: 'x', values: [0.2, 0.5] }],
});

const result = readHealthWindow(
  { ppg, motion },
  { clockId: 'watch', fromMs: 0, toMs: 30 },
);

console.log(result.ppg.timestampsMs); // 0, 10, 20
console.log(result.motion.timestampsMs); // 5, 27
```

The interval includes the start and excludes the end. You can also pass
recordings directly. Each signal keeps its arrival order, duplicates and
original sample rate. Align different clocks yourself before combining data.
The reader rejects mismatched clock IDs.

## Stop and check the result

```js
const result = await recording.stop();
await health.close();

if (result.reason === 'error') {
  console.error(result.error);
}
```

Use `await live.stop()` for a subscription. Inside a callback, return
`false` to stop instead of awaiting your own callback. For file playback
wait for `recording.done` and then close the API. Both handles also accept
`onStop(result)`. The reason is `done`, `stopped` or `error`. Stopping
an active read can close the connection. Reconnect before opening another reader.

## Estimate memory

`recording.stats()` reports allocated array bytes, sample count, overwritten
samples and out-of-order timestamps. Each sample uses 16 bytes for time and
rate, plus 8 bytes per channel. Use `precision: 'float32'` for 4 bytes per
channel if your values allow it. The default `maxBytes` is 8 MiB per buffer.
The limit applies to the rolling arrays. Snapshots, driver queues and any
batches you keep use additional memory.
