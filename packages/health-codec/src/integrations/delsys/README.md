# Delsys Trigno

<!-- generated overview -->

[All drivers](../README.md) / [Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Detailed guide](../../../docs/biofeedback/TRIGNO.md) · [API reference and types](#api-reference-and-types)

**Read muscle activity alongside movement.** Start the Trigno service. Connect to its main and auxiliary data ports for the two signal types.

**External resources** · [Trigno manual](https://delsys.com/downloads/USERSGUIDE/MAN-025-3-5-Trigno-SDK.pdf)

<details>
<summary>Supported formats and testing limits</summary>

Trigno multi-port TCP command/EMG/motion feed

Independent packet widths, endian/framing and worker proof. Actual server/model/license acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read muscle activity (EMG) once](#connect-and-read-once). Check the console for the result.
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

### Muscle activity (EMG) · Network feed · `trignoDevice`

#### Setup

Supply a connection function that opens the primary and auxiliary ports. The [Node example](../../../docs/biofeedback/TRIGNO.md) supplies the TCP connection for you.

[Find the connection settings and examples](../../../docs/biofeedback/TRIGNO.md).

| Pass in | Where it comes from |
| --- | --- |
| `connect` | A function that opens the connection when called. |
| `setup` | The connection settings your network reader needs to reach the sender. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ connect, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { trignoDevice } from 'health-codec/local/trigno';

export async function runSensor({ connect, setup }) {
  const sensor = trignoDevice(
    { emg: 'primary', accelerometer: 'aux' },
    connect,
  );
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getEmg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `emg`. Look for `samples`, `sampleRateHz`, `firstSampleIndex`. The connection closes after the read.

To try motion, change `device.getEmg()` to `device.getAccelerometer()` in the task. Look under `result.data.accelerometer`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `samples`, `sampleRateHz`, `firstSampleIndex`, `port`, `clockId` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `samples`, `sampleRateHz`, `firstSampleIndex`, `port`, `clockId` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `start`, `stop`, `read`, `query`, `querySensor`, `queryChannel`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('emg', (data) => {
  console.log(data?.samples, data?.sampleRateHz);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Muscle activity (EMG)** · Confirm the first primary column carries EMG and enable the mapped ports during setup. Extract one column from each row. The sample index gives nominal elapsed time.

~~~js
const recording = device.record('emg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const [rows, width] = data.samples.shape;
    if (!rows || !width) return;
    const values = data.samples.values.filter((_, i) => i % width === 0);

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSampleIndex * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: [{ key: 'primary-0', values }],
    };
  },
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
const recording = device.record('emg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    const [rows, width] = data.samples.shape;
    if (!rows || !width) return;
    const values = data.samples.values.filter((_, i) => i % width === 0);

    return {
      clockId: data.clockId,
      startTimeMs: data.firstSampleIndex * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: [{ key: 'primary-0', values }],
    };
  },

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
  for await (const reading of device.stream('emg')) {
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
const live = device.subscribe('emg', {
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

[API reference and types for `trignoDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) points to native TCP and codec routes.
[../../../TRIGNO.md](../../../docs/biofeedback/TRIGNO.md) documents exact port widths/rates,
read/command ownership, raw data, limitations and physical acceptance gates.

[protocol.ts](protocol.ts) owns framing/IEEE754 decoding and native query trees;
[types.ts](types.ts) describes exact metadata and query I/O; [client.ts](client.ts)
coordinates one base and independent port readers. [device.ts](device.ts)
registers explicit common metric/port mappings. Optional Node sockets and
decoding execute in the integration's owned worker. No vendor SDK is bundled.

<!-- generated driver guide -->

## Delsys Trigno local acquisition

`health-codec/local/trigno` implements the public Trigno TCP protocol independently.
`health-codec-node/trigno` owns its sockets, framing and float decoding in one
worker. It covers the documented modern and earlier port layouts, native status/
configuration queries and explicitly owned acquisition. No vendor SDK binary,
account or license key is bundled. A compatible installed Trigno SDK Server/TCU
and physical base are still required for actual hardware use.

## Common workflow

Pair/configure the sensors in the vendor application and enable its SDK server.
The host must own acquisition of the whole base. The adapter checks `MASTER?`
and refuses a non-master connection; it never sends `MASTER` to take control.

```js
import { createHealthApi } from 'health-codec/api';
import { trignoDevice } from 'health-codec-node/trigno';

const health = createHealthApi({
  muscles: trignoDevice({ emg: 'primary', accelerometer: 'aux' }),
});
const muscles = health.device('muscles');

try {
  const setup = await muscles.setup({
    source: authorizedWholeBaseSource,
    ownership: 'exclusive',
    slots: [1, 2],
  });
  if (setup.status !== 'ready') throw new Error('Base unavailable');
  const reading = await muscles.getData({
    emg: undefined,
    accelerometer: undefined,
  });
  if (reading.status === 'complete') {
    consume(reading.data.emg, reading.data.accelerometer);
  }
} finally {
  await muscles.disconnect();
}
```

Metric-to-port mapping is explicit. A primary port may carry EMG, EKG or another
sensor's primary signal; an auxiliary port may mix accelerometer, gyroscope,
orientation, force-adapter or other channels. Port names do not identify the
physiological modality. The example assumes the configured sensors actually
offer the named signals. Each getter retains the complete selected native port;
the app uses the reported sensor/channel metadata to select its channels.
One metric can own each port in a registration. Duplicate mappings to the same
socket are rejected; independent getters cannot drain it twice.

`getEmg()` / `getAccelerometer()` consume one bounded block. `stream('emg')` and
`stream('accelerometer')` keep their own socket/decoder leases. They can run
concurrently with one shared START; their sample counts and clocks stay
independent. Setup performs metadata reads and opens the selected sockets but
does not start or prefetch samples. The first read starts the owned acquisition.
Concurrent initial reads share that START acknowledgment.

The host registration represents **all columns on the selected base ports**.
Authorization must cover every included channel. `slots` selects which sensor
metadata to query; it is not a participant filter and does not remove other
sensors' raw columns. A gateway/server should expose a host-authorized
registration and host-owned setup, using the existing [device server](../../../docs/api/SERVER.md).

## Raw samples and clocks

Each `TrignoBatch` includes `source`, `port`, `descriptor`, `portDescriptor`,
`sequence`, `firstSampleIndex`, `sampleRateHz`, `clockId`, `samples`, `raw`,
`nativeLoss`, `transportLoss` and `acquisitionTimestamps`.

`samples` is a Float32Array with `[rows, columns]` shape and row-major layout.
`raw` retains exact owned wire bytes, including float NaN payloads and inactive
channel zeros. NaN/infinity and negative zero remain native values. Gains are
reported as metadata, not applied a second time to the already scaled SDK
output. No filter, physical unit conversion, calibration or clinical inference
is added. Native units and per-channel rates remain available from sensor
metadata and original query text.

The TCP format provides no acquisition timestamp or device packet-loss counter.
`acquisitionTimestamps`, `nativeLoss` and `transportLoss` therefore remain
**null**. `firstSampleIndex` is a local received-row counter starting at zero;
it is not proof of gap-free hardware acquisition. Each port/acquisition receives
a distinct clock ID, even if the host reuses its logical routing IDs. No UTC or
cross-port synchronization is fabricated from TCP receive time.

The SDK can resample before transmission. Modern port rates use its queried
`MAX SAMPLES ...?` divided by `FRAME INTERVAL?`. Sensor `nativeRateHz` and
`nativeSamplesPerFrame` remain separate from that transported rate. The
backwards-compatibility/upsampling replies are retained. Explicit readback of
changed byte order, rate or resampling settings closes the stale decoder.
Descriptors are setup snapshots; no continuous configuration polling is added.
The host's exclusive acquisition contract must prevent other clients from
changing the format during capture.

## Ports and model scope

| Port key | Default TCP port | Float columns per row | Rate handling |
| --- | --- | --- | --- |
| `primary` | 50043 | 16 | Queried max EMG samples / frame interval |
| `aux` | 50044 | 144 | Queried max AUX samples / frame interval |
| 16-channel primary | 50041 | 16 | Host supplies the exact transported earlier rate |
| 48-channel auxiliary | 50042 | 48 | Host supplies the exact transported earlier rate |

Earlier output has different sensor eligibility/layout and may duplicate modern
data. It is not silently merged with modern ports. Specify the observed sample rate for each of these ports. Standalone native options use `ports: ['primary', 'aux']`. Common factory
ports come from its metric mapping, so they are not repeated in setup.

The manual describes Avanti/Snap/Spring/EKG/Mini, Duo, Quattro/Galileo, FSR,
load-cell, goniometer and analog-adapter families on this SDK route. Sensor/mode
logs and all port columns remain accessible. This is protocol-level coverage,
not physical acceptance for every model/firmware. Multibandwidth allocation
uses the queried zero-based `STARTINDEX?`, EMG/AUX counts and channel metadata;
sensor slot number alone is not treated as a wire column. Native sensor types,
serials, firmware, mode, gain, samples, rate and units are preserved.

## Native tools and typed query results

`muscles.api.connection()` exposes `ready`, `query`, `querySensor`,
`queryChannel`, `read(port)`, `start`, `stop`, `close` and `closed`. Standalone
use is available through `createTrignoSession(options)`. Imports and common
factory construction are inert; standalone session construction opens its
owned worker. Always close it in `finally`.

```js
const native = muscles.api.connection();
const interval = await native.query('frameInterval');
interval.value; // number,seconds; interval.text is unchanged native text
const status = await native.querySensor(1, 'paired');
status.value; // boolean; native YES/NO stays in status.text
const units = await native.queryChannel(1, 1, 'units');
units.value; // string
const descriptor = await native.ready;
descriptor.sensors[0].channels[0].raw.rate.text;
```

Each reply has `{ command, text, lines, value }`. The parsed metadata value is
typed by the exact query; original text/line content remains intact. Supported
read trees cover all 26 documented read-query families:

- Base: `version`, `master`, `slave`, `triggers`, `backwardsCompatibility`,
 `upsampling`, `frameInterval`, `maxSamplesEmg`, `maxSamplesAux`, `endianness`,
 `baseSerial`, `baseFirmware`.
- Sensor: `type`, `serial`, `firmware`, `paired`, `active`, `emgChannelCount`,
 `auxChannelCount`, `startIndex`, `channelCount`, `mode`.
- Channel: `gain`, `samples`, `rate`, `units`.

START and STOP are separate native acquisition commands. Native query strings cannot
inject arbitrary commands. The public manual's appendix uses `RATE?`, whereas
one prose section says `RATES?`; this implementation uses the appendix's
`RATE?`. Its allocation section specifies zero-based start indices, while an
appendix example differs; that raw reply is retained and actual hardware
acceptance remains required. Unknown/rejected commands fail explicitly.

Pairing, mode/range/bandwidth writes, trigger configuration, firmware operations,
master takeover and `QUIT` are not implemented. Configure those in the vendor
application. Newer Discover/Aero/proprietary recording/HD-EMG routes require
their own SDK/entitlement and model audit; no compatibility is inferred from
this classic TCP protocol.

## Ownership, backpressure and cleanup

Each base has one command connection and one worker. Each selected data port
has a separate paused socket, partial-row buffer, decoder, queue and reader
lane. Control has its own single-request lane; control requests can report
`busy` during the initial START handshake. There is no hidden command queue.
The common pull layer now permits explicitly separate reader keys; other
integrations retain its single-reader default.

Only ports named in the mapping are opened, before START. Consume every opened
port you intend to keep recording; an unconsumed port can reach its bounded
socket capacity. Overflow fails visibly. It is not evidence of zero device or
SDK loss. Defaults are 1 MiB socket buffering, 1,024 rows per output block,
64 queued blocks per port, 64 KiB command framing and 1 MiB aggregate setup
reply metadata. Frames are decoded in one pass; only a partial row is carried
between chunks. Output sample/raw buffers transfer from the worker, while base
and per-port metadata are sent once and reused.

Getters/normal iterator return release their consumer lease while leaving the
owned acquisition alive. Disconnect/abort closes all selected data sockets,
attempts STOP only for this acquisition or an uncertain START acknowledgment,
then closes control and the worker. It does not issue `QUIT`. Explicit STOP
ends this acquisition; create a new session to start another epoch. No old
queued data is relabelled as a restarted session. Native STOP during an active
read returns `busy`; disconnect is the cancellation path for stalled readers.

`api.lastCloseResult` reports `stop` (`not-started`, `already-stopped`,
`acknowledged` or `failed`), original `stopReply`, `stopError`, per-port close
reports, incomplete `trailingBytes` by port and the Node worker's `forced` flag.
A failed STOP or terminated worker never claims the physical base stopped.
Native `INVALID COMMAND` / `CANNOT COMPLETE` errors also retain their original
rejected command/body on `.reply`. Application-facing common errors remain
sanitized.

Timeouts are bounded per command/read, plus Node startup/close deadlines. No
periodic polling or sample prefetch is added. Host-supplied structural byte
ports can use `createTrignoConnection`; browser applications use the existing
authenticated server/gateway rather than attempting browser-native TCP.

## Validation

24 main protocol/common checks, four new independent-reader checks, ten actual
TCP/worker checks and two new TCP deadline checks cover this increment. Eight
independent Python IEEE754/multiplex vectors cover both byte orders and all four
port widths at 3,592 byte-split positions. Tests include simultaneous EMG/AUX,
typed metadata, no prefetch, raw HTTP/socket encoding, ownership refusal,
cancellation, late initialization, format drift and failed/lost STOP replies.
Strict public main/Node declarations pass. Targeted existing regressions are
recorded in [trigno-coverage.json](../../../evidence/coverage/trigno-coverage.json); no full-suite rerun or
physical/vendor-server acceptance is claimed.

Primary reference: [Delsys MAN-025-3-5 SDK manual](https://delsys.com/downloads/USERSGUIDE/MAN-025-3-5-Trigno-SDK.pdf).
Current SDK availability/release notes are listed by
[Delsys Europe](https://delsyseurope.com/support/trigno-sdk/).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Muscle activity (EMG) · Network feed · Core · trignoDevice

`health-codec/local/trigno` · [Type declarations](../../../dist/local/trigno.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `trignoDevice({ emg: 'primary', accelerometer: 'aux' }, connect)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEmg()` | `result.data.emg` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('emg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('emg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('emg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `start`, `stop`, `read`, `query`, `querySensor`, `queryChannel`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof trignoDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  connect: Parameters<typeof trignoDevice>[1];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ connect, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof trignoDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEmg']>;
type Reply = Awaited<ReturnType<Device['getEmg']>>;
type EmgData = typeof result.data.emg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'emg'
  | 'accelerometer'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
