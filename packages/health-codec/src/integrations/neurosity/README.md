# Neurosity Crown / Notion

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/NEUROSITY.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Crown/Notion official SDK, selected BLE codec and BrainFlow**

Owned SDK/native adapter and actual playback proof. Account, transport and physical/current firmware acceptance pending.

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

**Choose a route** · Live SDK subscription · BrainFlow board session. Expand the other options below for their setup and examples.

### Live SDK subscription · `neurosityDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/eeg/NEUROSITY.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/NEUROSITY.md) as `setup`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { neurosityDevice } from 'health-codec/local/neurosity';

const sensor = neurosityDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data.eeg);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `neurosityDevice` |
| --- | --- |
| Read once | `getEeg()`, `getAccelerometer()`, `getEvents()` |
| Stream names | `eeg`, `accelerometer`, `events` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `close`, `stats` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `info` |
| `accelerometer` | `timestamp`, `acceleration`, `inclination`, `orientation`, `pitch` |
| `events` | `kind`, `native`, `receivedTimeMs`, `transport` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.info);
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>brainFlowProfileDevice · BrainFlow board session · health-codec-node/profiles</summary>

### BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Match the exact board model below. Supply the BoardController path, source identity and the connection settings for that model. Include `source`, `libraryPath` in `setup` (`BrainFlowProfileSetup`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

const sensor = brainFlowProfileDevice('neurosity-crown');
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEeg();

  if (result.status === 'ok') {
    console.log(result.data.eeg);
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
| Read once | `getEeg()` |
| Stream names | `eeg` |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `eeg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**eeg** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('eeg', {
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

`onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
let count = 0;
const live = device.subscribe('eeg', {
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

</details>

<!-- end overview -->

Integration ID: `neurosity`. [Full guide](../../../docs/eeg/NEUROSITY.md). [Machine-readable routes](integration.json).

- native: owned official SDK read adapter implemented; account/hardware validation pending. Sources: [sdk/client.ts](sdk/client.ts), [sdk/models.ts](sdk/models.ts), [sdk/validate.ts](sdk/validate.ts), [device.ts](device.ts). Imports: `health-codec/local/neurosity`.
- bluetooth: SDK transport adapter and independent binary codec; physical validation pending. Sources: [bluetooth/codec.ts](bluetooth/codec.ts), [sdk/client.ts](sdk/client.ts). Imports: `health-codec/local/neurosity`.
- native: Crown/Notion BrainFlow profiles implemented; native synthetic playback validated. Sources: [../../../../health-codec-node/src/integrations/neurosity/brainflow.mjs](../../../../health-codec-node/src/integrations/neurosity/brainflow.mjs), [../../../../health-codec-node/src/integrations/brainflow/profiles.mjs](../../../../health-codec-node/src/integrations/brainflow/profiles.mjs). Imports: `health-codec-node/profiles`.

Common typed handle: [neurosityDevice](device.ts) from `health-codec/local/neurosity`; full native tools use only `.api`.
Common typed handle: [brainFlowProfileDevice](../../../../health-codec-node/src/integrations/brainflow/profiles.mjs) from `health-codec-node/profiles`; full native tools use only `.api`.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.

<!-- generated driver guide -->

## Neurosity Crown / Notion

Public import: `health-codec/local/neurosity`. Integration-owned [SDK boundary](sdk/client.ts), [expected native models](sdk/models.ts), [independent Bluetooth decoder](bluetooth/codec.ts), [route metadata](integration.json) and [coverage audit](../../../evidence/coverage/neurosity-coverage.json).

The implementation is an independent coordinator around an **explicitly supplied, owned official SDK**, plus an independent binary decoder. It does not import the SDK, rxjs, Firebase or old device-decoder packages. Importing this module performs no login, scan, network request or acquisition. The caller chooses and installs `@neurosity/sdk` separately.

## Common workflow

```js
import { Neurosity } from '@neurosity/sdk';
import { createHealthApi } from 'health-codec/api';
import { neurosityDevice } from 'health-codec/local/neurosity';

const board = createHealthApi({
  crown: neurosityDevice({
    createClient: () => new Neurosity({ autoSelectDevice: false }),
    dispose: releaseOwnedSdk, // your SDK/auth lifecycle cleanup, explained below
  }),
}).device('crown');

await board.start({
  deviceId,
  authenticate: (sdk) => sdk.login({ apiKey }),
});

try {
  for await (const item of board.stream('eeg')) {
    if (item.status !== 'ok') break;
    consume(item.data.eeg, item.raw); // epoch + native event/receipt/transport context
  }
} finally {
  await board.disconnect();
}
```

`deviceId` must be the explicitly chosen claimed device, not an arbitrary participant ID. `authenticate` can implement API-key, email/password, custom-token or OAuth ID-token login; it can also verify an existing authenticated session in the freshly created SDK. Credentials are not captured in readings or diagnostics. The SDK owns its token refresh. `expectedUserId` optionally pins the authenticated UID; account/device changes always stop collection. Match the actual source to an authorized user in your host before any backend upload.

For an HTTP/socket backend, put `deviceId`, `expectedUserId` and `authenticate` in the host's `neurosityDevice({...})` factory instead. The client can then call `start({})` without sending a login function or account secret. Request values cannot override the host's authentication callback, and conflicting device/UID values fail before SDK creation. Use that definition in the existing server's principal-scoped device registry; authorization of which registry handle a client may use remains the host's responsibility.

Use `eeg: 'raw' | 'rawUnfiltered' | 'psd' | 'powerByBand'` in the factory. Default **rawUnfiltered** preserves unfiltered acquisition; `raw` is already filtered by Neurosity OS. Concrete generic inference makes `getEeg()` return the selected shape, not an arbitrary record. Other common routes are `getAccelerometer()` and `getEvents()`/their streams. Events default to status, original signal quality and streaming-state changes; choose `events` explicitly for quality V2, settings, focus, calm or OS version. One common consumer owns the session at a time; unrelated native subscription calls should not be mixed with it.

`board.api.connection().sdk` retains the exact concrete SDK type and its native JSDoc, including account/OAuth, settings, markers, haptics, recording, experiment, prediction, training and Bluetooth tools. Those native actions are not silently activated or advertised as health-codec's read wrappers. `board.api.bufferStats()` reports common-buffer counts. Low-level `connectNeurosity({...factory, ...setup, onReading, onError, signal})` offers the same ownership/validation gates for explicit callback pipelines and any selected native stream.

## Native data and clocks

| Stream | Expected output |
| --- | --- |
| raw / rawUnfiltered | `data: number[][]`, channel-major, and `info: {channelNames,samplingRate,startTime,notchFrequency?}` |
| PSD | `label:'psd'`, channel-major `psd`, `freqs`, and info with native notch metadata |
| Power by band | `gamma,beta,alpha,theta,delta` arrays by channel, plus info |
| Accelerometer | `timestamp,acceleration,inclination,orientation,pitch,roll,x,y,z`; native units retained |
| Signal quality | Channel-name map of `{standardDeviation,status}` with great/good/bad/noContact |
| Quality V2 | `timestamp,overall,byChannel`; each status has score, standardDeviation, spectrumSlope and adequate/degraded |
| Device status | Battery/charging, native state, sleep mode/reason, heartbeat and SSID; this can contain identifying network metadata |
| Settings | Optional lsl/osc/supportAccess/activityLogging/researchProgram flags; cloud account reads even if EEG uses Bluetooth |
| Focus / calm | Vendor awareness label/probability/timestamp; not a clinical interpretation added by this package |
| Streaming state | Connected flag, active wifi/bluetooth mode and configured fallback strategy |
| OS version | Native string |

Every acquisition envelope is `{kind,native,deviceId,receivedTimeMs,transport}`. The native object is retained by identity, with unknown finite JSON extension fields intact. Common `data.eeg` contains that epoch/PSD/band object; common `raw.native` is the exact SDK event, and `raw` adds context. Shape/size checks reject getters, cycles, malformed numeric arrays, channel/rate mismatches and oversized events. They do not rescale values or substitute unavailable readings with zero.

`info.startTime` is the SDK's native epoch-start timestamp, not receipt time or an LSL clock. The selected device supplies rate/channels; Crown's typical 256Hz and Notion's 250Hz are not hard-coded into processing. Stream context includes the **latest observed transport state**, not an atomic per-packet attestation. Unknown state remains null. SDK time synchronization or firmware accuracy is not inferred.

The SDK's Wi-Fi path goes through Neurosity cloud; its documented Bluetooth modes include Wi-Fi fallback. This adapter does **not** promise an offline/private-only path or prevent upstream fallback already performed by the SDK. Browser Bluetooth pairing/auth support is platform/firmware dependent and must be configured explicitly in `createClient`, usually from a user gesture. Node SDK Wi-Fi and native BrainFlow networking are separate routes. [Official streaming guide](https://docs.neurosity.co/docs/api/streaming/), [Web Bluetooth guide](https://docs.neurosity.co/docs/api/bluetooth-web/).

## Owned SDK cleanup

`dispose` is deliberately required. The wrapper first unsubscribes every observer it owns and fences late callbacks, then awaits the host's disposer. The audited SDK's `disconnect()` delegates only to the active transport; it is not a complete cross-transport/authentication cleanup guarantee. For Bluetooth, stop auto-connect and disconnect that transport; release the owned login/account state and cloud resources using your app's SDK lifecycle. Do not let another user's session share this instance. Reusing an instance is rejected even after closure.

No undocumented private SDK field is accessed. Full Firebase application lifetime remains the owning host's responsibility; native SDK subscription/logging behavior is not rewritten. A setup call that ignores cancellation cannot be forcefully interrupted by JavaScript: late completion is fenced and disposed, and a new setup cannot overlap the abandoned one through the common handle. Put that SDK in your own worker/process when hard termination is a requirement. Do not automatically ship SDK transport logs: upstream logs can contain native payloads or account/device details.

## Independent Bluetooth payload decoder

`decodeNeurosityBluetooth(bytes, {channelNames,sampleRateHz})` decodes the published SDK layout of each complete sample: **uint64 big-endian timestamp, uint16 big-endian marker, N float64 big-endian channel values**. It honors view offsets and rejects partial payloads, shared buffers, unknown formats and nonfinite amplitudes. Output has `BigUint64Array timestampsMs`, `Uint16Array markers`, owned Float64 channel arrays, rate and count. Timestamp words beyond Number's safe range remain exact; marker words are not dropped or relabeled.

This is a codec, not a Bluetooth login/GATT implementation. It assumes the correct characteristic and complete payload boundaries. There is no checksum or embedded rate/channel descriptor, so a byte-multiple alone cannot prove the chosen format. Maximum payload is 1MiB / 4,096 samples by default; an explicit sample limit can be raised within bounds.

`neurosityBluetoothToSignalBlock` checks every native timestamp against the declared rate before producing an owned dense block. Default 1.01ms tolerance covers integer-millisecond quantization; gaps, reversed clocks and unsafe timestamps fail instead of being resampled. The original exact timestamps and marker words remain available separately. This wire codec has synthetic tests, not physical-firmware validation.

## DSP and threading

`neurosityEpochToSignalBlock(reading, {source,sequence,unit})` copies only the selected raw/rawUnfiltered epoch into worker-owned Float64 arrays. The caller declares the verified unit; no physical scaling is assumed. PSD/band outputs are never treated as time-domain EEG. Use existing `health-codec/processing` filters and browser/Node signal workers; worker transfer detaches only the new buffers, preserving native SDK arrays. A dedicated-worker test exercises the actual output converter.

SDK observable callbacks have no producer credit/ACK. The adapter allows four pending readings / 1MiB by default (bounded overrides); overflow closes collection visibly rather than dropping/replacing old EEG. Normal stream return/getter completion unsubscribes only selected acquisition, preserving account/device guard observers. There is no polling, background drain, reconnection or duplicated sample-history queue added by the adapter. Firmware/cloud acquisition already active outside these subscriptions remains vendor behavior.

## BrainFlow / LSL and validation

BrainFlow supports Notion 1/2 and Crown through its native OSC/network route; this is not Web Bluetooth. Use the existing isolated native process and browser gateway described in [BRIDGES.md](../../../docs/api/BRIDGES.md), or the model profiles in [BRAINFLOW-PROFILES.md](../../../docs/eeg/BRAINFLOW-PROFILES.md). LSL is a separately configured source: select exact UID/source ID, inspect channel/rate/clock metadata and preserve corrections as evidence rather than overwriting timestamps. Do not enable LSL/OSC device settings automatically.

Audited source: official SDK **7.5.1**, commit `fe0fe332bf6cb9d3954cc12b2358becbcd264f06`. Nineteen focused tests cover selection, host-pinned backend login, ownership/cancellation, fallback metadata, selected shapes, malformed output, overload, synchronous callbacks, lossless binary words and real worker DSP. Public types compile against the published SDK using Bundler resolution. That SDK's current declaration barrel uses extensionless ESM paths; strict NodeNext cannot resolve its named exports without an upstream/package configuration adjustment. Health-codec's own declaration imports remain NodeNext-compatible; no `any` cast is needed to hide the SDK issue.

No Neurosity account, API key, physical Crown/Notion, browser Bluetooth session or sustained throughput/battery was tested. Recording/upload/experiment/license entitlements are native SDK operations and remain unverified. No diagnostic or treatment claim is added. [Brainwave reference](https://docs.neurosity.co/docs/api/brainwaves/), [SDK source](https://github.com/neurosity/neurosity-sdk-js/tree/fe0fe332bf6cb9d3954cc12b2358becbcd264f06).
