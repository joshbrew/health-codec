# Brain Products / BrainVision RDA

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/BRAINPRODUCTS.md) · [API reference and types](#api-reference-and-types)

**Read brain signals and event markers from BrainVision Recorder.** Enable the Recorder data feed and pass the incoming RDA messages to the reader.

**External resources** · [BrainVision RDA bridge](https://github.com/brain-products/LSL-BrainVisionRDA)

<details>
<summary>Supported formats and testing limits</summary>

BrainVision RDA signed 16/float32 → TCP/worker

Independent framing, markers and worker/HTTP checks. Physical Recorder/amplifier/current release acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read brain activity (EEG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Brain activity (EEG) · App-supplied data · `brainProductsDevice`

#### Setup

[Find the connection settings and examples](../../../docs/eeg/BRAINPRODUCTS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainProductsDevice } from 'health-codec/local/brainproducts';

export async function runSensor({ options }) {
  const sensor = brainProductsDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getEeg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `eeg`. Look for `samples`, `points`, `kind`. The connection closes after the read.

To try events, change `device.getEeg()` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `samples`, `points`, `kind`, `epoch`, `metadata` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `length` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.samples, data?.points);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('eeg')) {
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

Select `'events'` to receive the driver’s event data when enabled. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('events', {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `brainProductsDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Owned selected float32/signed16 TCP protocol implementation: [integration.json](integration.json).
Setup, typed getters, native I/O, boundaries and validation: [../../../BRAINPRODUCTS.md](../../../docs/eeg/BRAINPRODUCTS.md).

- `codec.ts`: independent browser-compatible bounded RDA envelope/Start/Data16/Data32/marker parser.
- `session.ts`: owned passive byte-port lifecycle, source pins, deadlines and cleanup.
- `device.ts`: `brainProductsDevice`, common EEG/marker getters and native `.api`.
- `signals.ts`: opt-in native-resolution projection and canonical block-local marker events.
- `types.ts`: complete supported native/host contracts and JSDoc.
- Transport: explicit read-only host byte port; existing `health-codec-node/ports` TCP and acquisition module-worker/HTTP hosting. No implicit LSL/BrainFlow/USB backend, global Recorder controls or mandatory SDK.
- Opaque state/impedance/INFO bodies and physical/current-version acceptance remain separate work.

<!-- generated driver guide -->

## Brain Products / BrainVision RDA

The `health-codec/local/brainproducts` entry independently reads BrainVision Recorder's **RDA float32 or signed 16 TCP stream**, with typed EEG and marker getters. It needs no BrainFlow, LSL, amplifier SDK or third-party JavaScript backend. Recorder and its licensed, configured amplifier remain the source; this is not a direct USB driver or blanket compatibility claim for every Brain Products amplifier.

Enable Remote Data Access in the selected Recorder installation and start monitoring or recording there. The vendor's established float32 port is **51244**; signed 16 uses **51234**. Use the actual operator-approved source IP/port. No discovery, remote recording control, login, reconnect or automatic fallback runs.

```js
import { createHealthApi } from 'health-codec/api';
import {
  brainProductsDevice,
  rdaMicrovolts,
} from 'health-codec/local/brainproducts';
import { openTcpPort } from 'health-codec-node/ports';

const api = createHealthApi({
  recorder: brainProductsDevice({
    source: {
      targetUserId: 'participant-1',
      connectionId: 'recorder-session',
      deviceId: 'selected-recorder',
      transport: 'tcp',
    },
    openPort: (signal) =>
      openTcpPort({
        host: '127.0.0.1',
        port: 51244,
        signal,
        readTimeoutMs: null,
      }),
  }),
});

const board = await api.start('recorder', {});

try {
  const result = await board.getEeg();
  if (result.status === 'ok') {
    const native = result.data.eeg; // RdaData; every configured source channel
    const displayChannels = rdaMicrovolts(native); // optional channel-major Float64Array[]
    console.log(native.metadata.channels, native.samples, displayChannels);
  }
} finally {
  await board.disconnect();
}
```

`openTcpPort` uses Node built-ins and an explicitly selected IP literal. A browser cannot connect to raw TCP itself: register this same definition in an existing `health-codec-node/server` acquisition module, then use the authenticated browser client. No browser socket extension, WebSocket-to-RDA server, native RDA binary or new backend is required. Host registration owns IP/port, user, device and source encoding; remote setup cannot retarget those values.

For an existing module worker/HTTP application:

```js
// acquisition.mjs
import { brainProductsDevice } from 'health-codec/local/brainproducts';
import { openTcpPort } from 'health-codec-node/ports';

export function createDevices() {
  return {
    recorder: {
      setup: {},
      device: brainProductsDevice({
        source: {
          targetUserId: 'participant-1',
          connectionId: 'rda',
          deviceId: 'selected-recorder',
          transport: 'tcp',
        },
        openPort: (signal) =>
          openTcpPort({
            host: '127.0.0.1',
            port: 51244,
            signal,
            readTimeoutMs: null,
          }),
      }),
    },
  };
}
```

```js
// Trusted Node host: keep token/permission policy in your application's host.
import { startHealthDemoWorker } from 'health-codec-node/server';

const host = await startHealthDemoWorker({
  moduleUrl: new URL('./acquisition.mjs', import.meta.url),
  ownerId: 'participant-1',
  deviceIds: ['recorder'],
  allowedOrigins: ['https://your-app.example'],
  sockets: false,
});
// Distribute host.url / host.token only through your authenticated application.
```

```js
// Authorized browser client. Supply your registration type as a generic for exact remote hints.
import { connectHealthServer } from 'health-codec/api/remote';

const client = await connectHealthServer(url, { token });

const board = await client.start('recorder');
for await (const result of board.stream('eeg')) {
  if (result.status === 'ok') consume(result.data.eeg, result.raw);
}
await client.close();
```

See [server hosting](../../../../health-codec-node/README.md) for transport permissions, deployment and app-owned authorization. The demo host is an integration example, not a hospital/production authorization policy.

## Selecting the wire format

Omitting `format` keeps the explicit float32 default. Select signed 16 together with the corresponding trusted TCP port; the adapter never chooses ports or falls back automatically.

```js
const definition = brainProductsDevice({
  format: 'int16',
  source,
  openPort: (signal) =>
    openTcpPort({
      host: '127.0.0.1',
      port: 51234,
      signal,
      readTimeoutMs: null,
    }),
});
const board = createHealthApi({ recorder: definition }).device('recorder');
await board.start({});
const reading = await board.getEeg();
if (reading.status === 'ok') {
  reading.data.eeg.samples; // Int16Array; nativeType: 2; format: "int16"
}
await board.disconnect();
```

`createRdaDecoder({ format: 'int16' })` and `connectRda({ format: 'int16', source, openPort })` use the same selector. Exact hints propagate through `.api.connection().read()`, getters, streams and the typed remote client. A runtime format union produces a discriminated native union; narrowing `packet.format` selects the corresponding array/type. An explicit int16 type parameter alone cannot substitute for the runtime selector. `decoder.format` and `connection.format` expose the pinned selection.

## Native data and familiar handles

| API | Output and behavior |
| --- | --- |
| `board.getEeg()` / `board.stream('eeg')` | `data.eeg: RdaData<F>`; `raw: RdaReading`. Sample-major native values of the selected format, source metadata, every channel, markers, uint32 block number and continuity evidence. |
| `board.getEvents()` / `board.stream('events')` | `data.events: readonly HealthEvent[]`; original full reading in `raw`. Selects the next block containing markers. |
| `board.api.connection().read()` | One `RdaReading`: Start, selected Data16/Data32, Stop or opaque envelope. Native callbacks and extra messages are never silently converted into EEG. |
| `board.api.connection().metadata()` | Current immutable `RdaMetadata` after a checked Start; undefined before Start, after Stop or close. Does not read or consume another block. |
| `.stats()` on that connection | Completed records, pending/allocated bytes, fragments, epoch and active/closed state. |
| `board.api.lastCloseResult` | Forced/native-close confirmation, discarded partial byte count, `nativeAcquisitionStopped: false`. |
| `connectRda(options)` | Same native session without the common coordinator. `.read()`, `.metadata()`, `.stats()`, `.close()`; caller owns lifecycle. |
| `createRdaDecoder(options)` | Browser/worker-compatible, transport-free incremental parser. `.feed(bytes, emit)` returns consumed bytes; return false from emit to retain the unconsumed suffix at the caller. `.finish()` rejects partial EOF; `.close()` releases state. |
| `rdaMicrovolts(data)` | Explicit native-resolution multiplication into newly owned, channel-major Float64 arrays; native values/raw stay unchanged. |
| `rdaMarkerEvents(reading)` | Canonical events from one checked data reading, without reading or modifying the source. |

**One reader, one cursor.** Choosing a getter consumes matching and intervening envelopes; getters are not independent subscriptions or a replay cache. If an application needs EEG plus markers from the same interval, read `getEeg()`/its stream and inspect its included `markers`, or derive events with `rdaMarkerEvents(result.raw)`. Concurrent readers return busy. No background drain, polling or fan-out queue is added. Start/Stop/lifecycle messages remain available through native `.read()`; the common getter skips unrelated messages with the existing bounded skip policy.

The selected Recorder channel list can include EEG, ECG, EOG and auxiliary channels. Labels alone do not prove sensor type or units; this route does not invent ECG/EMG getters or filter/relabel channels. Native values are **resolution steps**, matching the pinned vendor client's multiplication by per-channel sensitivity. `samplingIntervalUs` is retained as the exact source double; the nominal rate is `1e6 / samplingIntervalUs`. Optional scaling is not a fresh calibration or clinical validity assertion. Float NaN, infinity and signed zero are preserved numerically; original bits are authoritative in `raw`.

## Envelope, markers and source clocks

The independent parser checks the exact 16-byte RDA GUID, 24-byte packed little-endian header, total uint32 size and native type. Start (1) contains channel count, float64 sampling interval, float64 resolutions and one NUL-terminated label per channel. Data16 (2) and Data32 (4) contain block number, points per channel, marker count, interleaved signed 16 or float32 samples and the same size-delimited markers. Stop (3) is header-only and clears active metadata. A subsequent Start begins a new local epoch. Data without a checked active Start is rejected.

Markers retain their zero-based block position, native duration, signed channel (-1 means all), type, description and complete raw record, including extension bytes. Duration may extend beyond this block. Position/channel/string boundaries and record sizes are checked. Text encoding is not specified by the pinned source. Default `textEncoding: 'ascii'` decodes only seven-bit text; choose `'utf-8'` or `'windows-1252'` only for a verified source. Undecodable text remains undefined and original bytes remain available; canonical marker codes use exact type-byte hex with a distinct code system when text is undecoded.

There is **no absolute acquisition/UTC timestamp** in these messages. `receivedTimeMs` is host receipt time for the final contributing host chunk. `receivedPacketIndex` is a local envelope counter. Canonical marker clocks are block-relative sample positions in an owner/connection/device/epoch/received-record/block namespace, never a reconstructed global sample timeline. RDA block numbers are uint32: wrap from 4294967295 to 0 is contiguous, forward gaps report missing *blocks*, duplicates remain visible, and backward/large jumps remain ambiguous. No missing samples are estimated, synthesized or interpolated. NEWSTATE (5) breaks block-counter continuity; its undocumented body remains opaque.

INFO (9), NEWSTATE, impedance (6–8), keepalive (10000) and unknown native envelopes retain exact raw bytes without a guessed payload schema. Both **16-bit Data16 (2) / port51234** and **float32 Data32 (4) / port51244** use the same implementation with explicit format selection. A data message of the other format fails visibly without reconnecting, guessing or switching. Native impedance/state/INFO interpretation, direct amplifier SDKs, remote-control commands and model/firmware-specific acceptance need separate audits. Socket close never sends a global Stop or changes Recorder acquisition.

## Bounds, ownership and efficiency

| Option | Default | Maximum / meaning |
| --- | --- | --- |
| `maxMessageBytes` | 8 MiB | 16 MiB including header; checked before frame allocation |
| `maxChannels` | 256 | 1024 |
| `maxPoints` | 65536 | 1048576 points per channel/block |
| `maxSampleValues` | 1048576 | 4194304 aggregate points × channels |
| `maxMarkers` | 4096 | 65536 |
| `maxStringBytes` | 4096 | 65536 per text field, excluding terminator |
| `maxFragments` | 4096 | 65536 contributing feed calls per partial message |
| `maxRecordsPerFeed` | 256 | 4096; stop earlier with callback credit |
| `maxChunkBytes` | 64 KiB | 1 MiB per native host read |
| `timeoutMs` | 15000 ms | 300000 ms, whole open/read, not renewed by fragments |
| `closeTimeoutMs` | 2000 ms | 30000 ms |

The frame byte budget includes two bytes per int16 value or four per float32 value. Shared dimensions, marker bounds, parser credit, ownership and cleanup apply to both formats. All 65536 signed 16 words are tested without rounding or a float32 intermediate.

One header scratch, one checked message allocation, one retained host chunk and one current result; samples get an owned native Int16Array or Float32Array. Marker raw records are views into their owned frame. There is no repeated whole-buffer concatenation or per-sample timer. Microvolt projection allocates only when requested. The caller controls retained results; these bounds do not bound an application's own history or native TCP/kernel buffers. The Node paused-mode source has its own buffering limits and visible overflow failure. Backpressure pauses host reads; it does not promise that Recorder or its native buffers can wait forever.

The session snapshots host chunks, pins source metadata, reserves each port once and forwards a lifetime signal to the factory. Abort, deadline, malformed input and capacity failures close only the owned link. Late opening results are closed. A forced close, abandoned I/O or unconfirmed native cleanup keeps a quarantine lease; a second connection cannot borrow that port. Cleanup waits for native close and pending I/O within its bounded caller wait. No automatic reconnect, retries, keepalive writes, DNS expansion or recording-state changes occur.

## Source audit and validation

The route was independently implemented from the [official Brain Products RDA client](https://github.com/brain-products/LSL-BrainVisionRDA), pinned at `dbc27fed53b73803c1944e8b22dd5131e1e19639`, particularly `rda_message.h` and its data32/resolution handling. The vendor-authored [Recorder 1.23.0003 manual, revision027 (2020-11-09), pages180–182](https://www.nmr.mgh.harvard.edu/~tatiana/BrainVisionManuals/Recorder_and_VideoRecorder/20201109_Recorder.pdf) explicitly defines signed 16 Data16 and the matching Data32 layout. That public manual is source evidence for this implementation, not a claim that current Recorder releases are identical. File hashes, scope and access gates are recorded in [coverage](../../../evidence/coverage/brainproducts-coverage.json). Vendor code, manuals, SDKs and binaries are not redistributed. The current [vendor download page](https://www.brainproducts.com/downloads/recorder-1/) links newer examples/manuals behind account access; those were not accessed or assumed equivalent.

Validation uses ten original independent Python `struct` vectors for both formats across 1/2/3/8/32-channel streams, exact sample and scaled values, uint32 wrap, marker duration and extension bytes. Focused tests cover every byte split, one-byte fragments, coalescence, native float words, malformed dimensions/strings/markers/GUIDs, budgets, source ownership, cancellation, whole deadlines, late opening, forced cleanup and precise TypeScript hints. Actual local TCP sources also pass through the acquisition module worker and authenticated HTTP to typed arrays/canonical events, with zero source writes and no optional backend installed.

Run the 35 focused checks with `node --test packages/health-codec/tests/brainproducts.test.mjs packages/health-codec/tests/brainproducts-int16.test.mjs packages/health-codec-node/tests/brainproducts.test.mjs`. `scripts/check-brainproducts-browser.mjs` runs the same independent source vectors and common host-byte workflow in a real browser module worker using a host-supplied Playwright/Edge installation. It does not open raw TCP in the browser. The isolated installed-archive check includes both actual TCP/worker/HTTP format routes and requires no optional backend.

These are synthetic/reference protocol checks. Physical amplifiers, current Recorder 1/2 releases, site settings, actual source text encoding, sustained throughput, non-Windows native hosts and clinical/site acceptance remain unverified. A source-owned timestamp, serial number, channel type or consent identity cannot be inferred from this protocol; app/backend registration supplies ownership and permissions.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Brain activity (EEG) · App-supplied data · Core · brainProductsDevice

`health-codec/local/brainproducts` · [Type declarations](../../../dist/local/brainproducts.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `brainProductsDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `metadata`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof brainProductsDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof brainProductsDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
