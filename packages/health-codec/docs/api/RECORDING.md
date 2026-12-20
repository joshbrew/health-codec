# Read and record a stream

| What you need | Use |
| --- | --- |
| Every decoded reading, including events and raw data | [subscribe](#show-each-reading) |
| A callback every 100 samples, a chart, or a rolling history | [record](#collect-samples-in-batches) |
| Your own read loop and driver options | [stream](DEVICE-ACCESS.md) |
| A specific field or a custom clock | [select](#choose-what-to-record) |
| Several signals with different timing | [One buffer per signal](#compare-signals-with-different-sample-rates) |

Use `(await device.capabilities()).stream` to see which metrics the driver can stream.
This works with [local and remote devices](../start/RECIPES.md). A service that only offers
history queries still uses its getters. You can copy the results into a buffer yourself.

## Connect a device

Call this function from a Connect button in a browser with Web Bluetooth.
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
The next read waits for your function to finish.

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

- **batchSize** sets how many samples per channel trigger a callback. The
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
      channels: [
        { key: 'eeg', unit: 'count', values: channel.digital },
      ],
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
