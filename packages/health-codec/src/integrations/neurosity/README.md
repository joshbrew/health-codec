# Neurosity Crown / Notion

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/NEUROSITY.md) · [API reference and types](#api-reference-and-types)

**Collect EEG and headset events from a Crown or Notion.** Sign in through the Neurosity SDK and select a headset. A separate BrainFlow example covers the Crown.

**External resources** · [Neurosity streaming API](https://docs.neurosity.co/docs/api/streaming/)

<details>
<summary>Supported formats and testing limits</summary>

Crown/Notion official SDK, selected BLE codec and BrainFlow

Owned SDK/native adapter and actual playback proof. Account, transport and physical/current firmware acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Brain activity (EEG)](#setup) | Live SDK subscription · Core | Read, subscribe, save messages |
| [neurosity-crown](#option-1) | BrainFlow board session · Node | Read, subscribe, collect samples |

The first example is open below. For a different one, follow its link and expand the heading.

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

For browser Bluetooth, use HTTPS or localhost and start pairing from a user action. For a Capacitor app, follow the [Bluetooth plugin and permission setup](../../../docs/sensors/CAPACITOR-BLE.md).

### Brain activity (EEG) · Live SDK subscription · `neurosityDevice`

#### Setup

Set options.createClient and options.dispose to open and release the SDK. Use the authorized account and select the headset you own.

[Find the connection settings and examples](../../../docs/eeg/NEUROSITY.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. |
| `setup` | Include the exact device ID as deviceId and an authenticate function that signs in through your SDK. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { neurosityDevice } from 'health-codec/local/neurosity';

export async function runSensor({ options, setup }) {
  const sensor = neurosityDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

**What you should see** · The console shows the reading under `eeg`. Look for `info`. The connection closes after the read.

To try motion, change `device.getEeg()` to `device.getAccelerometer()` in the task. Look under `result.data.accelerometer`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `info` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `timestamp`, `acceleration`, `inclination`, `orientation`, `pitch` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `kind`, `native`, `receivedTimeMs`, `transport` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `start`, `stop`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `neurosityDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>neurosity-crown · BrainFlow board session · Node · brainFlowProfileDevice</summary>

### Brain activity (EEG) · BrainFlow board session · `brainFlowProfileDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3 and the BrainFlow BoardController library for your platform.

Use this setup for 'neurosity-crown'. Check the [board settings](../../../docs/reference/SUPPORT.md#brainflow-model-profiles) before starting.

| Pass in | Where it comes from |
| --- | --- |
| `libraryPath` | Full path to the native library on the computer that runs Node. |
| `targetUserId` | The ID your app uses for the person who owns these readings. |
| `deviceId` | The ID of the device or store you selected. |
| `params` | The connection settings for this board, such as its serial port or IP address. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ libraryPath, targetUserId, deviceId, params })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { brainFlowProfileDevice } from 'health-codec-node/profiles';

export async function runSensor({ libraryPath, targetUserId, deviceId, params }) {
  const setup = {
    libraryPath,
    params,
    source: {
      targetUserId,
      deviceId: deviceId,
      connectionId: crypto.randomUUID(),
      transport: 'brainflow',
    },
  };
  const sensor = brainFlowProfileDevice('neurosity-crown');
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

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

**What you should see** · The console shows the reading under `eeg`. Look for `channels`, `timestamps`, `sampleRateHz`. The connection closes after the read.

**No data?** Check the BoardController path and the model settings. Close any other app using the board.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `timestamps`, `sampleRateHz`, `native`, `sequence` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('describe')`, `device.command('insertMarker', input)` |
| `device.api` | `connection`, `stats`, `profile` |
| `device.api.connection()` | `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,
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

[API reference and types for `brainFlowProfileDevice`](#api-2)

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

`info.startTime` is the SDK's native epoch-start timestamp, not receipt time or an LSL clock. The selected device supplies rate/channels; Crown's typical 256 Hz and Notion's 250 Hz are not hard-coded into processing. Stream context includes the **latest observed transport state**, not an atomic per-packet attestation. Unknown state remains null. SDK time synchronization or firmware accuracy is not inferred.

The SDK's Wi-Fi path goes through Neurosity cloud; its documented Bluetooth modes include Wi-Fi fallback. This adapter does **not** promise an offline/private-only path or prevent upstream fallback already performed by the SDK. Browser Bluetooth pairing/auth support is platform/firmware dependent and must be configured explicitly in `createClient`, usually from a user gesture. Node SDK Wi-Fi and native BrainFlow networking are separate routes. [Official streaming guide](https://docs.neurosity.co/docs/api/streaming/), [Web Bluetooth guide](https://docs.neurosity.co/docs/api/bluetooth-web/).

## Owned SDK cleanup

`dispose` is deliberately required. The wrapper first unsubscribes every observer it owns and fences late callbacks, then awaits the host's disposer. The audited SDK's `disconnect()` delegates only to the active transport; it is not a complete cross-transport/authentication cleanup guarantee. For Bluetooth, stop auto-connect and disconnect that transport; release the owned login/account state and cloud resources using your app's SDK lifecycle. Do not let another user's session share this instance. Reusing an instance is rejected even after closure.

No undocumented private SDK field is accessed. Full Firebase application lifetime remains the owning host's responsibility; native SDK subscription/logging behavior is not rewritten. A setup call that ignores cancellation cannot be forcefully interrupted by JavaScript: late completion is fenced and disposed, and a new setup cannot overlap the abandoned one through the common handle. Put that SDK in your own worker/process when hard termination is a requirement. Do not automatically ship SDK transport logs: upstream logs can contain native payloads or account/device details.

## Independent Bluetooth payload decoder

`decodeNeurosityBluetooth(bytes, {channelNames,sampleRateHz})` decodes the published SDK layout of each complete sample: **uint64 big-endian timestamp, uint16 big-endian marker, N float64 big-endian channel values**. It honors view offsets and rejects partial payloads, shared buffers, unknown formats and nonfinite amplitudes. Output has `BigUint64Array timestampsMs`, `Uint16Array markers`, owned Float64 channel arrays, rate and count. Timestamp words beyond Number's safe range remain exact; marker words are not dropped or relabeled.

This is a codec, not a Bluetooth login/GATT implementation. It assumes the correct characteristic and complete payload boundaries. There is no checksum or embedded rate/channel descriptor, so a byte-multiple alone cannot prove the chosen format. Maximum payload is 1 MiB / 4,096 samples by default; an explicit sample limit can be raised within bounds.

`neurosityBluetoothToSignalBlock` checks every native timestamp against the declared rate before producing an owned dense block. Default 1.01 ms tolerance covers integer-millisecond quantization; gaps, reversed clocks and unsafe timestamps fail instead of being resampled. The original exact timestamps and marker words remain available separately. This wire codec has synthetic tests, not physical-firmware validation.

## DSP and threading

`neurosityEpochToSignalBlock(reading, {source,sequence,unit})` copies only the selected raw/rawUnfiltered epoch into worker-owned Float64 arrays. The caller declares the verified unit; no physical scaling is assumed. PSD/band outputs are never treated as time-domain EEG. Use existing `health-codec/processing` filters and browser/Node signal workers; worker transfer detaches only the new buffers, preserving native SDK arrays. A dedicated-worker test exercises the actual output converter.

SDK observable callbacks have no producer credit/ACK. The adapter allows four pending readings / 1 MiB by default (bounded overrides); overflow closes collection visibly rather than dropping/replacing old EEG. Normal stream return/getter completion unsubscribes only selected acquisition, preserving account/device guard observers. There is no polling, background drain, reconnection or duplicated sample-history queue added by the adapter. Firmware/cloud acquisition already active outside these subscriptions remains vendor behavior.

## BrainFlow / LSL and validation

BrainFlow supports Notion 1/2 and Crown through its native OSC/network route; this is not Web Bluetooth. Use the existing isolated native process and browser gateway described in [BRIDGES.md](../../../docs/api/BRIDGES.md), or the model profiles in [BRAINFLOW-PROFILES.md](../../../docs/eeg/BRAINFLOW-PROFILES.md). LSL is a separately configured source: select exact UID/source ID, inspect channel/rate/clock metadata and preserve corrections as evidence rather than overwriting timestamps. Do not enable LSL/OSC device settings automatically.

Audited source: official SDK **7.5.1**, commit `fe0fe332bf6cb9d3954cc12b2358becbcd264f06`. Nineteen focused tests cover selection, host-pinned backend login, ownership/cancellation, fallback metadata, selected shapes, malformed output, overload, synchronous callbacks, lossless binary words and real worker DSP. Public types compile against the published SDK using Bundler resolution. That SDK's current declaration barrel uses extensionless ESM paths; strict NodeNext cannot resolve its named exports without an upstream/package configuration adjustment. Health-codec's own declaration imports remain NodeNext-compatible; no `any` cast is needed to hide the SDK issue.

No Neurosity account, API key, physical Crown/Notion, browser Bluetooth session or sustained throughput/battery was tested. Recording/upload/experiment/license entitlements are native SDK operations and remain unverified. No diagnostic or treatment claim is added. [Brainwave reference](https://docs.neurosity.co/docs/api/brainwaves/), [SDK source](https://github.com/neurosity/neurosity-sdk-js/tree/fe0fe332bf6cb9d3954cc12b2358becbcd264f06).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Brain activity (EEG) · Live SDK subscription · Core · neurosityDevice

`health-codec/local/neurosity` · [Type declarations](../../../dist/local/neurosity.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `neurosityDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `bufferStats` |
| `device.api.connection()` | Connection members · `start`, `stop`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof neurosityDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof neurosityDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof neurosityDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'accelerometer'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>neurosity-crown · BrainFlow board session · Node · brainFlowProfileDevice</summary>

`health-codec-node/profiles` · [Type declarations](../../../../health-codec-node/src/profiles.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `brainFlowProfileDevice('neurosity-crown')` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `BrainFlowProfileSetup`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `await device.command('describe')` | Check `status` before using the command’s `data`. |
| `await device.command('insertMarker', input)` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats`, `profile` |
| `device.api.connection()` | Connection members · `insertMarker`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof brainFlowProfileDevice<'neurosity-crown'>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  libraryPath: string;
  targetUserId: string;
  deviceId: string;
  params: NonNullable<Exclude<Settings, { playback: true }>['params']>;
};
~~~

The typed function starts with `export async function runSensor({ libraryPath, targetUserId, deviceId, params }: SensorInputs) {`.

Change `const setup =` to `const setup: Settings =`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof brainFlowProfileDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEeg']>;
type Reply = Awaited<ReturnType<Device['getEeg']>>;
type EegData = typeof result.data.eeg;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

</details>

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
