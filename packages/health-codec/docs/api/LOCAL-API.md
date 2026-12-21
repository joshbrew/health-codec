# Read a local device

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](API.md)

<details>
<summary>On this page</summary>

- [Bluetooth heart rate and Bangle.js](#bluetooth-heart-rate-and-banglejs)
- [Threaded serial and raw electrical/optical data](#threaded-serial-and-raw-electricaloptical-data)
- [Bounds, ownership and recovery](#bounds-ownership-and-recovery)
- [Custom callback sources](#custom-callback-sources)
- [Other existing local families](#other-existing-local-families)
- [BrainFlow, LSL and browser native gateways](#brainflow-lsl-and-browser-native-gateways)
- [Validation](#validation)

</details>
<!-- end guide navigation -->

Use a local driver when the device sends data to the phone or computer running your app. For records that have already synced to an account, see [Cloud accounts](CLOUD.md).

| What do you have? | Start here |
| --- | --- |
| A Bluetooth heart rate strap | [Connect and display each reading](DEVICE-ACCESS.md#connect-a-heart-rate-strap-and-show-each-reading) |
| A Bangle.js watch | [Install the watch app](../wearables/BANGLE.md) and [read a pulse signal](#bluetooth-heart-rate-and-banglejs) |
| A USB or serial board | [Decode serial readings](#threaded-serial-and-raw-electricaloptical-data) |
| An LSL publisher or BrainFlow board | [Choose a native connection](DEVICE-ACCESS.md#first-class-lsl-and-brainflow) |
| A device with its own SDK | [Wrap an existing callback](#custom-callback-sources) |

## Bluetooth heart rate and Bangle.js

Choose one example. Run the function from a Connect button in a secure browser with [Web Bluetooth](https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API). Pass the wearer’s ID from your app.

### Read the strap once

~~~js
import { createHealthApi } from 'health-codec/api';
import { heartRateDevice } from 'health-codec/api/local/heart-rate';

export async function readPulse(targetUserId) {
  const health = createHealthApi({ strap: heartRateDevice() });

  try {
    const strap = await health.start('strap', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    const result = await strap.getHeartRate();

    if (result.status !== 'ok') {
      throw new Error(result.status);
    }

    const pulse = result.data.heartRate;
    console.log(pulse.hr, 'beats per minute');
    console.log(pulse.rrIntervalsMs, 'milliseconds between beats');
  } finally {
    await health.close();
  }
}
~~~

Some straps send only a heart rate. In that case `rrIntervalsMs` is empty. For ongoing updates, use [`subscribe`](RECORDING.md#show-each-reading).

### Read a batch from the watch

Open the [Espruino IDE](https://www.espruino.com/ide/) and start the [Bangle companion](../wearables/BANGLE.md) on your watch. This example reads one batch of optical pulse data, also called PPG.

```ts
import { createHealthApi } from 'health-codec/api';
import { bangleDevice } from 'health-codec/api/local';

export async function readWatch(targetUserId: string) {
  const health = createHealthApi({ watch: bangleDevice() });

  try {
    const watch = await health.start('watch', {
      targetUserId,
      connectionId: crypto.randomUUID(),
    });

    for await (const reading of watch.stream('ppg')) {
      if (reading.status !== 'ok') {
        throw new Error(reading.status);
      }

      console.log(reading.data.ppg.channels, reading.data.ppg.timestampsMs);
      break;
    }

    console.log(watch.api.lastStopResult?.discardedSamples);
    await watch.api.connection().ping();
  } finally {
    await health.close();
  }
}
```

The watch connects first. Then each common read/stream starts only its selected native event. A
one-shot getter waits for a batch and completes native `stop` before returning.
Normal stream return/break stops that event while keeping the connection usable.
`lastStopResult` retains the companion's explicit discarded-sample count; stopping
does not promise that every hardware sample has been delivered. Sequential
getters start separate sessions of sampling, not a synchronized multimodal capture.
For simultaneous native streams, use the original Bangle API directly and own its
callbacks/lifecycle, or provide a dedicated plug-in with the required semantics.

PPG `raw`/`filt` are firmware counts, not volts. BPM/confidence are native estimates.
Accelerometer axes use the companion's g scale; magnetic axes retain device units
and heading degrees. Pressure includes degC/hPa/m. Watch clocks remain distinct
from host receipt time; no UTC acquisition timestamps or fixed PPG rate are
invented. BLE heart-rate timestamps are host receipt Unix milliseconds; RR retains
the native client's documented conversion from 1/1024 seconds to milliseconds.
The common layer does not repeat that conversion or compute HRV.

Both setup types retain the native structural `bluetooth`/`device` options. Bangle
also accepts its native `transport`. For Capacitor, create the existing
[`createCapacitorBluetooth`](../sensors/CAPACITOR-BLE.md) adapter and pass it as `bluetooth`:
`await strap.setup({targetUserId, connectionId, bluetooth})`. The host owns the
shared adapter and should await `bluetooth.close()` when all its sessions finish.
No Capacitor runtime is imported by this API. Preselect an authorized native
device/transport if asynchronous host authorization would outlast user activation.

## Threaded serial and raw electrical/optical data

```ts
import { createHealthApi } from 'health-codec/api';
import { serialDevice } from 'health-codec/api/local';

const health = createHealthApi({ optical: serialDevice(['ppg']) });
const optical = health.device('optical');
const setup = await optical.setup({
  targetUserId: 'owner',
  connectionId: 'optical-session',
  deviceId: 'my-port',
  open: { baudRate: 115200 },
  profile: 'interleaved',
  settings: {
    sampleRateHz: 100,
    format: 'int16',
    littleEndian: true,
    channels: [
      { key: 'red', unit: 'count' },
      { key: 'infrared', unit: 'count' },
    ],
  },
  batchSamples: 64,
  maxInFlight: 1,
});
if (setup.status === 'ready') {
  try {
    const result = await optical.getPpg();
    if (result.status === 'ok') {
      result.data.ppg.channels; // full ProcessedBlock, never guessed channel subsets
      result.data.ppg.processing; // invalid samples, transforms, unit/latency diagnostics
      result.data.ppg.clockId; // native worker clock label
      result.raw === result.data.ppg;
    }
  } finally {
    await optical.disconnect();
  }
}
```

The example configuration is for a device that actually emits that interleaved
int16 format; it does not detect an arbitrary serial protocol. Supply the real
device's framing/channel/rate settings. `metrics` declares host-known semantics,
not an automatic sensor classifier. Multiple labels return successive whole
blocks: `getData({ppg: undefined, accelerometer: undefined})` consumes two blocks.
Dynamic serial channel names remain runtime strings rather than invented literals.

The original `SerialConnectionOptions` (minus owned callbacks/signal) remain in
setup: processing pipelines, batch sizes, in-flight/read limits, chooser filters,
preselected port, worker URL/factory and shutdown bounds. Setup starts acquisition
in the existing dedicated worker; framing and filtering stay off the UI thread.
Normal getter completion/stream return releases its consumer lease but leaves
the worker/port alive and preserves filter state. Call `disconnect` to terminate
them. [README processing/serial documentation](../../README.md) describes existing DSP
and simulator options; [DEVICE-PROFILES.md](../sensors/DEVICE-PROFILES.md) describes the
separate vendor-profile acquisition API, which is not auto-selected here.

The default worker URL still resolves relative to the native serial module.
Custom Node/native embeddings may inject a compatible worker/port implementation;
this factory does not install a Node serial driver. Acquisition credit remains
held while the consumer works; hardware/OS serial buffers can still overflow if
the device cannot pause, so bounded JavaScript memory is not a lossless recording
guarantee. Choose native in-flight/bridge bounds together.

## Bounds, ownership and recovery

Each factory accepts `maxBufferedReadings` (default 4, range 1–64) and
`maxBufferedBytes` (default 1 MiB, range 1 byte–64 MiB). Both include the batch
currently held by a consumer. Built-in byte estimates count unique full backing
allocations per reading plus 1 KiB of metadata allowance; they are retained-payload
budgets, not a measurement of total JavaScript heap, native or worker memory.
Native packet/worker limits apply independently. The ring buffer uses constant
time enqueue/dequeue; no polling, resampling, history storage or payload copy is
added. Bangle/serial buffers already decoded/processed by the native layer remain
the same objects in the common result.

The physical session has one common consumer lease. A concurrent getter/stream
gets `source-error` with code `busy`; it cannot replace another consumer's route.
ACK-capable sources await callback credit until the consumer advances to its next
frame, returns its iterator, or disconnects. Passive BLE HR notifications cannot
be paused: a stalled reader that exceeds either bound closes the owned link and
exposes failure. No frame is silently replaced. Passive sources can buffer before
or between getters; Bangle ignores idle/unselected events because its reads start
and stop a specific stream. `device.api.bufferStats()` reports counts/bytes and
received/delivered/ignored/discarded counters without exposing samples or secrets.

Common getters return after stop has completed. Normal stream return awaits stop
without first aborting the session. Cancellation, per-pull deadline, overflow,
native disconnect, selector/start/stop failure close the owned physical session
and release pending readers/credit. Errors expose sanitized codes, not native
exception text. The facade's readiness state is not a live radio monitor: after
any such fault, explicitly `disconnect()` before `setup()` to reset it. Setup
cancellation fences late connections; a still-pending open cannot start another
connection. Return/close iterators explicitly when manually driving `next()`.
Per-pull deadlines cover outstanding reads, not time spent processing a yielded
frame. An abandoned yielded iterator retains its lease until returned or its
device disconnects.

Create a fresh factory instance for each independently owned physical session.
Calling `.api.connection()` before setup or after physical close throws
`LocalDeviceError('closed')`. The returned connection has all original methods
and JSDoc; native commands bypass common authorization/concurrency and can
conflict with active common readers. Do not mix native sampling controls with a
common consumer. Registration IDs and `targetUserId` are routing labels, not
proof of patient identity, ownership, permission or sharing. The host supplies
those checks through its existing policies and credentials.

## Custom callback sources

`callbackDevice<Input, Connection, Reading, Routes>(options)` retains the exact
inferred types. `connect(input, {push, fail}, lifetimeSignal)` runs only at setup
and returns `Promise<Connection>`, where `Connection` has `closed` and `close()`.
The lifetime signal belongs to the physical connection. It stays live through a
normal read/stream stop and aborts on fault or disconnect.

`routes` is an object of metric keys with a pure, cheap synchronous
`select(nativeReading, connection)` and optional `start(connection)` /
`stop(connection)`. Return `undefined` from select for unrelated native readings;
return the native object or an explicitly justified projection for matching
readings. Select may be called during admission and delivery; it must not mutate
data or perform asynchronous work. Start/stop may return promises, and the typed
native stop return is exposed as `device.api.lastStopResult`.

`retainedBytes(reading)` supplies a safe integer estimate including full backing
allocations and metadata. `push(reading): Promise<void>` settles when credit is
released. Await it in a credit/ACK producer; callback-only transports must handle
rejection (for example `void push(reading).catch(fail)`). Call `fail(error?)` on
native failure/disconnect. Close should be idempotent, wake native pending reads
and remove listeners. Do not await the producer's held credit from stop: the
bridge releases that credit after stop. No mutable shared buffer may be reused
while its credit is held. `bufferWhileIdle:false` is suitable for explicit-start
protocols; the passive default retains bounded pre-read data.

The runnable [offline example](../../examples/local-api.mjs) demonstrates this contract
with synthetic raw PPG and proves credit/identity/cleanup. Run
`node examples/local-api.mjs` after building. It does not request a device or
start background sampling outside its controlled example.

## Other existing local families

<details>
<summary>Connection details for specific models and file formats</summary>

[Pupil Core](../motion/PUPIL-CORE.md) adds typed gaze/pupil/event/video handles and native Remote/IPC access through `health-codec/local/pupil-core`; optional `health-codec-node/pupil-core` owns real ZeroMQ. Core Pupil Time seconds remain distinct from Neon timestamps.

[BrainAlive](../eeg/BRAINALIVE.md) and [AAVAA V3](../eeg/AAVAA.md) provide independent bounded notification decoding with typed host-supplied connect/start/stop and common electrical/events getters. The host's native methods, raw packets and concrete stop diagnostics remain typed.

Radio configuration and physical acceptance are separate work.

[OYMotion](../motion/OYMOTION.md), [Enophone](../eeg/ENOPHONE.md) and [Synchroni](../eeg/SYNCHRONI.md) use the same `brainFlowProfileDevice(id)` factory and common getters.

Setup types distinguish explicit first-device discovery from mandatory Bluetooth identifiers; raw matrices and unverified vendor clock/loss semantics stay intact.

[ADS1299 raw captures](../sensors/ADS1299.md) use `ads1299Device(metric, {channels, connect})`, typed host setup/native methods, and sample-major arrays. Optional Float64/BigInt64 capture timing remains separate from an ADC frame’s absent clock.

[Galea](../eeg/GALEA.md) adds the typed electrical `getEog` vocabulary alongside its native EEG/EMG/optical/biofeedback groups. [ANT](../eeg/ANT-NEURO.md) and [PiEEG](../eeg/PIEEG.md) retain the same common/native ownership contracts and their exact model/platform limits.

[Shimmer3/3R SDK adapter](../biofeedback/SHIMMER-SDK.md): `shimmerDevice(options, mapping)`, common getters, `createShimmerProjection(mapping)` and exact native `.api.connection().sdk` types.

[Shimmer3](../biofeedback/SHIMMER.md) uses `brainFlowProfileDevice('shimmer3')`, typed SDK metrics and same-frame grouping. The native route does not expose all original wire fields; direct 3/3R SDK access is separate; Verisense/dock remain pending.

[Delsys Trigno](../biofeedback/TRIGNO.md) registers explicit metric/port maps (for example EMG plus auxiliary motion) with one native base owner and independent reader leases. Native tools stay on `.api.connection()`.

[SNIRF files](../files/SNIRF.md) share `getNirs()` with live optical handles while retaining their native row-major file matrix and clocks. Streams end at EOF.

[NIRS/fNIRS](../optical/NIRS.md) provides `getNirs()` via `health-codec/local/nirs` and `health-codec-node/nirs`; native connection tools stay on `.api.connection()`.

[Polar](../wearables/POLAR.md) adds `polarPpiDevice()` for native interval/BPM/quality data through `getHeartRate`, and explicit gyro/magnetometer/pressure/temperature registrations through `polarDevice`. Native controls remain on `.api.connection()`.

[Source selection](HEALTH-ORIGINS.md) now binds native publisher IDs across history, changes and scoped cursors. Android predicates and actual bridge capabilities are tested; Apple source queries remain platform-validation pending.

[Neon](../motion/NEON.md) adds typed `getGaze`, `getPupil`, `getEvents`, motion and encoded `getVideo`/`getAudio` mappings through `health-codec/local/neon`; `health-codec-node/neon` owns RTSP/UDP/status/time echo.

One selected stream per handle; getters stop their stream without stopping global recordings.

New integration-owned factories use this same workflow with separate imports:
[Neurosity](../eeg/NEUROSITY.md) from `health-codec/local/neurosity`,
[BITalino](../biofeedback/BITALINO.md) from `health-codec/local/bitalino`, and
[native board profiles](../eeg/BRAINFLOW-PROFILES.md) from `health-codec-node/api`.
BITalino exposes only explicitly mapped metric getters and model-specific native
controls; `raw` retains all selected ADC/digital channels and wire/counter evidence.
Its first read starts acquisition and disconnect stops/closes it. This differs
from Bangle's per-getter start/stop behavior described below.

[Movesense](../sensors/MOVESENSE.md), from `health-codec/local/movesense`, uses exact
firmware-specific stream definitions with the same mapped-getter workflow.
Setup verifies the GSP serial/protocol; each common getter subscribes/unsubscribes
its native resource and preserves raw packets. Typed native GET, clock/logger
controls and bounded log downloads remain on `.api.connection()`.

[EMOTIV Cortex](../eeg/EMOTIV.md), from `health-codec/local/emotiv`, adds `emotivDevice` with literal stream mappings, exact user/headset setup, descriptor-driven native batches and full typed tools under `.api.connection()`.

Common completion unsubscribes and exposes undelivered coordinator tails via `.api.lastStopResult`; disconnect closes only the created session. EEG activation is explicit.

[NeuroSky / ThinkGear](../eeg/NEUROSKY.md) from `health-codec/local/neurosky` adds protocol-specific `neuroskyDevice('serial'|'connector', mapping, options)`. Common reads are demand-driven and preserve whole native packet/message batches.

Original unknown fields, sparse estimates and absence of source timing remain explicit; `.api.connection()` exposes firmware-specific serial controls or typed JSON recording/history tools.

The optional Node helper supplies loopback TCP, while `health-codec/local/serial-port` provides reusable configurable Web Serial lifecycle.

</details>

| Factory | Common read/stream metrics | Native output |
| --- | --- | --- |
| `bangleDevice(bounds?)` | `ppg`, `heartRate`, `accelerometer`, `magnetometer`, `pressure` | `BangleBatchFor<metric>` with literal stream/channel names, Float64 channel arrays, watch timestamps, quality and source metadata |
| `heartRateDevice(bounds?)` | `heartRate` | `HeartRateReading`: sensor BPM, RR milliseconds, contact state, optional accumulated energy, host receipt time and source identity |
| `serialDevice(metrics, bounds?)` | The explicit unique semantic labels supplied by the host | Whole `ProcessedBlock`: original worker result, channels, source/sample clock, sequence, nominal rate and processing diagnostics |
| `callbackDevice(options)` | The metric keys in `options.routes` | Each selector's inferred data type alongside the exact native callback reading as `raw` |

Unsupported getters return `status:'unsupported'`. Capabilities describe registered
routes; device firmware/companion capability negotiation can still reject a route.
No local sleep, HRV statistic or blood-pressure capability is inferred from a
heart-rate, RR or barometric reading. Pressure batches include temperature and
altitude as native channels, rather than advertising unrelated separate sensors.
Polar, medical/fitness BLE, device-profile, Wear, LSL and BrainFlow common factories
are listed in the [access index](../reference/DEVICE-ACCESS-COVERAGE.md); their exact setup and
native controls remain source-specific. See [the setup guide](DEVICE-ACCESS.md).

`health-codec/api/local-sources` exports the following typed factories. Native
options/callback ownership and physical validation limits remain in the respective
protocol guides. None of these factories adds a new device family.

| Factory | Setup and routing | Native result/control |
| --- | --- | --- |
| `polarDevice({ecg: {measurement: 'ecg', sampleRateHz: 130, resolutionBits: 14}})` | Supply actual advertised settings for each registered `ecg`/`ppg`/`accelerometer` metric; setup takes native Polar options | Whole `PolarSignalBlock`, exact bigint device time and PMD timing evidence; each common read starts/stops its selected measurement |
| `standardBleDevice({weight: standardBleProfiles.weight})` | Register unique exact profiles under metric names; setup takes native standard options without `profiles` | Full native reading with its selected measurement type; feature reads remain on `.api.connection().features` |
| `profileBleDevice('muse', {ppg: ['ppg2']})` | Register known characteristic stream IDs; setup explicitly selects at least these native streams | Whole `DeviceReading`, packet counters/metadata/original bytes; native write/read/start/stop remain available |
| `profileSerialDevice('cyton',['eeg', 'events'])` | Setup takes the existing vendor-worker serial options; profile framing/baud defaults remain authoritative | Whole native sample packets for the declared sensor labels; `events` selects logs/status/unknown packets; worker ACK stays held through consumer processing |
| `wearDevice(client, {ppg: ['samsung.ppg']})` | Supply an existing `createWearClient` and exact native stream IDs; setup uses its native start options | Whole `WearBatch`, exact bigint timestamps, masks, extras and dropped counters; `lastCloseResult` retains native stop counters |

Polar settings negotiate against the selected hardware rather than assuming a
maximum rate. Profile acquisition is passive by default: configure vendor modes
through the native connection as required. `startOnSetup:true` explicitly sends
only the profile's declared default start command; absent/unsafe commands fail.
There is no implicit Muse preset selection, calibration or synthesized full-head
frame from independent electrode notifications.

Standard/profile passive notifications keep their bounded native queues in
addition to this bridge's bounds. Whole native readings are routed by profile or
stream ID. Unrelated readings are counted as ignored, not relabelled. A common
reader owns only one selected metric at a time; use the native API for concurrent
multimodal recording. Wear is a pull source: setup starts native acquisition,
normal reader return releases its lease, and disconnect stops the watch session.
Its native idle lease and actual watch permissions/arming remain authoritative.

## BrainFlow, LSL and browser native gateways

`health-codec-node/api` exports `brainFlowDevice` and `lslDevice`; it is an optional
Node import, never part of a browser bundle. Example:

```ts
import { createHealthApi } from 'health-codec/api';
import { brainFlowDevice, lslDevice } from 'health-codec-node/api';

const health = createHealthApi({
  board: brainFlowDevice({
    eeg: { preset: 0, channels: ['row:1', 'row:2'] },
  }),
  inlet: lslDevice(['events']),
});
// Real native options: explicit SDK path, host-authorized source identity,
// boardId/params/presets or exact LSL selector. No global discovery is triggered.
await health.device('board').setup(boardOptions);
const result = await health.device('board').getEeg();
if (result.status === 'ok') {
  result.data.eeg.channels; // explicitly selected rows, sharing native arrays
  result.raw.channels; // every original row, including counters/marker/clock
  result.raw.timestamps; // original native seconds, unchanged
  result.raw.native; // occupancy/saturation; exact dropped count stays null
}
await health.close();
```

BrainFlow routes explicitly select DEFAULT=0/AUXILIARY=1/ANCILLARY=2 and optional
native `row:N` keys. Setup rejects unselected presets before opening and verifies
channels against actual descriptors before readiness. Empty/missing channel
projections cannot masquerade as a supported metric. Each preset has its own
clock/rate/sequence; grouped getters consume successive native batches, not a
simultaneous snapshot. Units remain unknown unless configured explicitly. Even
when SDK metadata lists the same electrodes under EEG/ECG/EMG, the host must
declare the actual measurement semantics.

LSL labels are likewise host declarations about the selected stream. Every native
format is retained, including exact BigInt64 and string markers with embedded
NUL/Unicode; irregular streams can have nominal rate zero. Native LSL source
seconds are not Unix time. `device.api.connection().clockCorrection()` returns
offset/uncertainty/reference-clock evidence without rewriting any sample times.
BrainFlow handles expose their own software-marker operation; an LSL inlet's
type does not expose BrainFlow markers or outlet pushes. Outlet/discovery APIs
remain explicit native operations, not metric getters.

`pullDevice` is also exported for custom SDKs. `connect(input, lifetimeSignal)`
returns a session with `closed`, optional `ready`, and `close()`. Each metric route
has a native `read(connection): Promise<Reading|null>` and synchronous `select`.
One native pull is outstanding per physical session, with no background drain,
prefetch, sample copy or additional sample queue. Empty reads back off from 10 ms
to 250 ms (configurable through `emptyPollMs`/`maxEmptyPollMs`); timers exist only
while a consumer is actively waiting. No heartbeat keeps an abandoned SDK alive.
Native ring saturation/overwrite and idle expiry remain visible native behavior.

Normal getter completion/iterator return leaves the acquisition session alive;
disconnect releases it. Cancellation/fault closes immediately, including while
native startup is awaiting readiness; late connections cannot activate a stale
handle. `device.api.lastCloseResult` retains the native `{forced}` cleanup report.
`device.api.stats()` counts pulls, empty pulls, ignored and delivered batches.
Custom selectors that discard unrelated batches have a per-reading skip bound
(default 64); exceeding it closes rather than spinning through an infinite stream.

For browsers, `health-codec/api/bridges` exports `gatewayDevice(['eeg'])`. Setup
takes `createBrowserGatewaySession` options: operator-provided loopback URL,
ephemeral token, configured stream ID, optional worker URL and explicit processing
policy. The shipped worker still owns socket/decoding/DSP; no native FFI enters
the UI. It exposes the same whole native batches. The host still enforces exact
origin, resource ownership, patient routing and operation allowlists. No browser
request can choose an arbitrary SDK library path or board configuration.

See [BRIDGES.md](BRIDGES.md) for native process/thread ownership, hard frame/native
ring limits, timestamp semantics, lease/shutdown behavior and the distinct trust
boundary of LSL LAN discovery. Configure native and common deadlines together;
source-specific commands use the original native request guard and bypass facade
authorization. Do not issue them concurrently with a common native pull.

## Validation

The focused check runs 48 tests: 27 existing common facade/source cases and 21
new local cases. They exercise native BLE decoding via structural GATT, the
actual shipped Bangle companion in a controlled runtime, and the actual serial
acquisition/filter worker in Node with a synthetic worker-owned port. Checks
cover full allocation bounds, overflow, ACK ordering, stop/disconnect, failure,
cancellation/deadline, late opens and typed public consumers. Strict browser ESM
and declarations build without runtime dependencies. These checks do not validate
physical sensors, sustained radio/serial throughput, current firmware or actual
browser/Capacitor hardware. Existing native-layer validation is documented in
each protocol's guide.

The subsequent existing-family binding pass adds 11 pull lifecycle checks and seven
native-family wire checks, plus source-selected positive/negative public type
consumers. Thirty-one optional native/gateway checks passed without skips using
real BrainFlow 5.19 synthetic boards and liblsl 1.17.7 loopback, covering all seven
LSL formats, clocks/metadata, original buffers, cancellation, validation and
stop/release. One additional test exercises the actual shipped browser worker in
a Node worker against the real synthetic native host and loopback gateway. That
worker harness is distinct from a real browser or physical-device test.
