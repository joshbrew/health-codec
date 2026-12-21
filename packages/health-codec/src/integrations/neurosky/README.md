# NeuroSky / ThinkGear

<!-- generated overview -->

[All drivers](../README.md) / [EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Detailed guide](../../../docs/eeg/NEUROSKY.md) · [API reference and types](#api-reference-and-types)

**Read raw EEG and headset status messages.** Use a ThinkGear serial connection or a running ThinkGear Connector service.

**External resources** · [ThinkGear docs](https://developer.neurosky.com/docs/doku.php?id=thinkgear_communications_protocol)

<details>
<summary>Supported formats and testing limits</summary>

ThinkGear serial packets and Connector JSON service

Independent packets, explicit controls and native/common tools. Physical model/radio and earlier service/OS acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read brain activity (EEG) once](#connect-and-read-once). Check the console for the result.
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

### Brain activity (EEG) · Serial feed · `neuroskyDevice`

#### Setup

Use a ThinkGear serial connection. Configure the raw EEG sample rate for your model. The raw and telemetry routes share the packet reader.

[Find the connection settings and examples](../../../docs/eeg/NEUROSKY.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | Provide the source identity and the function that opens the selected port. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { neuroskyDevice } from 'health-codec/local/neurosky';

export async function runSensor({ setup }) {
  const sensor = neuroskyDevice('serial', { eeg: 'raw', events: 'telemetry' });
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

**What you should see** · The console shows the reading under `eeg`. Look for `raw16`, `raw8`, `packets`. The connection closes after the read.

To try events, change `device.getEeg()` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `raw16`, `raw8`, `packets`, `firstReceivedRaw16Index`, `sampleRateHz` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `raw16`, `raw8`, `packets`, `firstReceivedRaw16Index`, `sampleRateHz` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('eeg', (data) => {
  console.log(data?.raw16, data?.raw8);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Brain activity (EEG)** · Set the known nominal rate in setup. Only raw 16-bit values advance this counter. Read telemetry separately and inspect the native packets for quality.

~~~js
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.raw16.length) return;
    if (!data.sampleRateHz) throw new Error('Supply the EEG sample rate');

    return {
      clockId: 'received-samples',
      startTimeMs: data.firstReceivedRaw16Index * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: [{ key: 'eeg', unit: 'count', values: data.raw16 }],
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
const recording = device.record('eeg', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  select(data) {
    if (!data.raw16.length) return;
    if (!data.sampleRateHz) throw new Error('Supply the EEG sample rate');

    return {
      clockId: 'received-samples',
      startTimeMs: data.firstReceivedRaw16Index * 1000 / data.sampleRateHz,
      sampleRateHz: data.sampleRateHz,
      channels: [{ key: 'eeg', unit: 'count', values: data.raw16 }],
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `neuroskyDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `neurosky`. [Full guide](../../../docs/eeg/NEUROSKY.md). [Machine-readable routes](integration.json).

- serial: independent native packet/row decoder,firmware-specific controls and common handles implemented; physical models and serial/radio validation pending. Sources: [models.ts](models.ts), [codec.ts](codec.ts), [commands.ts](commands.ts), [serial.ts](serial.ts), [device.ts](device.ts), [signals.ts](signals.ts), [port-session.ts](port-session.ts), [shared Web Serial byte port](../../transports/serial/byte-port.ts). Imports: `health-codec/local/neurosky`.
- native: typed JSON ThinkGear Connector authorization,telemetry and explicit recording/history/user commands implemented; actual earlier service/OS compatibility pending. Sources: [connector-contracts.ts](connector-contracts.ts), [connector.ts](connector.ts), [json.ts](json.ts), [../../../../health-codec-node/src/integrations/neurosky/connector.mjs](../../../../health-codec-node/src/integrations/neurosky/connector.mjs). Imports: `health-codec/local/neurosky`, `health-codec-node/neurosky`.

Common typed handle: [neuroskyDevice](device.ts) from `health-codec/local/neurosky`; full native tools use only `.api`.

Imports are inert. See the guide for scope, clocks, permissions and validation limits.

<!-- generated driver guide -->

## NeuroSky / ThinkGear

`health-codec/local/neurosky` implements the documented ThinkGear serial packet protocol and JSON ThinkGear Socket Protocol (TGSP). `neuroskyDevice` supplies common mapped getters with protocol-specific types; `.api.connection()` keeps the native serial controls or connector recording/history tools. The implementation is independent and imports no NeuroSky, device-decoder or other vendor runtime.

These are **published protocols from earlier devices**, not proof that a current headset, connector installation or OS exposes them. Sources reviewed on 2026-10-22: [serial protocol](https://developer.neurosky.com/docs/doku.php?id=thinkgear_communications_protocol), [socket protocol](https://developer.neurosky.com/docs/doku.php?id=thinkgear_socket_protocol), [Connector development guide](https://developer.neurosky.com/docs/lib/exe/fetch.php?media=thinkgear_connector_development_guide.pdf), [SDK reference](https://developer.neurosky.com/docs/doku.php?id=thinkgear.net_sdk_dev_guide_and_api_reference), [ThinkGear product overview](https://developer.neurosky.com/docs/doku.php?id=what_is_thinkgear). Reviewed source hashes and exact implemented/gated coverage are in [neurosky-coverage.json](../../../evidence/coverage/neurosky-coverage.json).

## A few-line local workflow

For a port already selected by the user or host:

```js
import { createHealthApi } from 'health-codec/api';
import { neuroskyDevice } from 'health-codec/local/neurosky';
import { openSerialBytePort } from 'health-codec/local/serial-port';

const headset = createHealthApi({
  headset: neuroskyDevice(
    'serial',
    {
      eeg: 'raw',
      events: 'telemetry',
    },
    {
      source: {
        targetUserId,
        connectionId,
        deviceId,
        transport: 'web-serial',
      },
      openPort: (signal) =>
        openSerialBytePort(selectedPort, { baudRate: 57600, signal }),
      sampleRateHz: 512, // explicitly verified nominal rate for this hardware/configuration
    },
  ),
}).device('headset');

await headset.start({});

try {
  const result = await headset.getEeg();
  if (result.status === 'ok') consume(result.data.eeg.raw16, result.raw);
} finally {
  await headset.disconnect();
}
```

Run a browser's `navigator.serial.requestPort()` from a user gesture before this example, or explicitly rediscover the authorized port in a supported worker. `57600` and `512` are **example configuration choices**, not auto-detected or universal product constants. `start()` opens the selected port; the first getter reads its already-streaming data. No command changes the hardware mode automatically.

The reusable `openSerialBytePort` accepts an explicit baud rate and fixed 8N1/no-flow-control setup. It shares one exclusive native-port lease with the existing BITalino wrapper, including across their separate public ESM imports. Opening, read/write deadlines, close cancellation, native lock release and late-open quarantine are shared. A native Node/mobile serial binding can instead supply the structural `ThinkGearPort` interface. No new COM-port dependency or mobile SDK is bundled.

ThinkGear serial can travel over UART, a USB serial adapter or a paired Bluetooth Classic/RFCOMM serial port **when that platform exposes it**. It is not a proprietary BLE service implementation. General Web Bluetooth/Capacitor BLE support does not turn Classic SPP into BLE. Mobile SDK/BLE variants need their documented vendor bridge and remain unimplemented here.

## Connector workflow

```js
import { createHealthApi } from 'health-codec/api';
import { neuroskyDevice } from 'health-codec/local/neurosky';
import { openThinkGearConnector } from 'health-codec-node/neurosky';

const headset = createHealthApi({
  headset: neuroskyDevice(
    'connector',
    {
      eeg: 'raw',
      events: 'telemetry',
      power: 'power',
    },
    {
      source,
      authorization: {
        appName: applicationName,
        appKey: applicationIdentifier40Hex,
      },
      enableRawOutput: true,
      sampleRateHz: verifiedNominalRate,
      openPort: (signal) => openThinkGearConnector({ signal }),
    },
  ),
}).device('headset');
await headset.start({});

try {
  /* await headset.getEeg(), or consume headset.stream('eeg') */
} finally {
  await headset.disconnect();
}
```

The optional Node helper opens **loopback TCP**, default `127.0.0.1:13854`, with optional `::1` or an explicit local port. It reuses the existing bounded raw TCP transport and adds no dependency. The official Connector guide supplies that default endpoint. This is TCP, not WebSocket: a browser needs an authorized [HTTP/socket host](../../../docs/api/SERVER.md), rather than pointing `WebSocket` at that port. The host pins the port factory, participant/device routing and permitted native commands. A browser caller cannot supply another host's native factory.

`appKey` is a stable 40-hex **application identifier**, not a cloud API key, OAuth token or cryptographic proof of wearer identity. Default setup sends authorization once, waits for `isAuthorized:true`, then explicitly requests `Json` or `EventListener` mode. A denial closes the link and gives common `setup()` an `action-required` native-permission result. `start()` throws `HealthStartError` with that action; approve the app and explicitly retry. There is no hidden retry/reconnect or fallback to unauthenticated acquisition.

The 2012 Connector development guide says that release ignored authorization requests entirely. Only select the no-authorization option in `authorization.mode` if the operator has verified this behavior. Each batch reports the selected mode in `authorizationMode`. It is never inferred after an error or timeout. The default remains required authorization. Neither mode proves which physical headset or person the global connector is using: **host-selected device/participant binding is required**, and routing metadata is not a native identity claim. `setUser` only affects the vendor's recording-user workflow; it is not wearer verification or login.

## Common getters and exact native data

Literal mappings expose the corresponding getters and retain the chosen protocol's native type. Routes are `raw`, `telemetry`, `power`, `all`; direct serial additionally permits `heartRate` and `rrInterval` when that specific device actually emits them. A getter selects the next batch containing that family. It does not promise that a given model offers the route. Unsupported/absent data eventually reaches the configured read deadline.

Successful results keep `{ data:{eeg:batch}, raw:batch }` for the EEG example. A selected batch retains **all its original packet/message fields**, including other families in the interval. Separate getters consume successive intervals, not an atomic multisensor snapshot. `all` exposes diagnostic/native messages as well as sensors. Sequential shared consumers own one reader; stop a common iterator before using native request/response commands. There is no background drain or copied last-known-value cache. An idle device/connector may continue producing data; transport buffers are bounded, and the next read is not guaranteed to start at wall-clock “now.”

### Direct serial

`ThinkGearSerialBatch` contains owned `packets`, `raw16:Int16Array`, `raw8:Uint8Array`, source identity, sequence, receipt time, nominal rate if supplied, received raw16-word index, configuration generation and decoder diagnostics. Each packet retains its exact complete bytes, payload view, checksum and **ordered rows**. Duplicate rows remain separate. A row's `bytes` is a view into the owned packet, not reused decoder scratch memory.

| Code | Typed native row | Representation |
| --- | --- | --- |
| `0x01` | `battery` | Earlier battery byte shown in the official example; not converted to percent/volts |
| `0x02` | `poorSignal` | Unsigned byte, including native off-head value 200 |
| `0x03` | `heartRate` | Native heart-rate byte, documented for EGO; not inferred for EEG-only headsets |
| `0x04`, `0x05` | `attention`, `meditation` | Native eSense estimates; zero remains the vendor unavailable value |
| `0x06` | `raw8` | Native unsigned high-bit output; TGEM-specific, not synthesized from raw16 |
| `0x07` | `rawMarker` | Native raw-section marker byte; not a UTC timestamp or sample counter |
| `0x80` | `raw16` | Big-endian signed 16-bit counts, exact -32768..32767 |
| `0x81` | `powerFloat` | Eight big-endian IEEE float32 values; original nonfinite words remain recoverable from bytes |
| `0x83` | `powerAsic` | Eight big-endian unsigned 24-bit native power values |
| `0x86` | `rrInterval` | Native unsigned 16-bit milliseconds between R peaks; no RR synthesized from BPM |
| Other/extended | `unknown` | Exact code, extended-code level and value bytes retained |

Serial power order is `delta,theta,lowAlpha,highAlpha,lowBeta,highBeta,lowGamma,midGamma`. These native power outputs are not relabelled as a newly calculated PSD or clinical interpretation. Raw ADC scaling/offset is model-specific and is not guessed as microvolts.

The current serial document describes blink/mind-wandering concepts but does not assign usable direct-serial codes for them; it specifically places blink detection in TGCD/TGC/SDK software. Consequently code `0x16` and other undocumented values remain opaque rows here. No blink algorithm is invented or declared hardware coverage from older third-party parsers.

Packets use `AA AA`, length 0..169, payload and one's-complement checksum, for a maximum 173 bytes. EXCODE prefixes and variable-length rows follow the actual specification. The streaming decoder reuses a 173-byte scratch buffer and returns consumed input length so a caller can retain a coalesced suffix. No per-byte object or timer is allocated. A sync/search budget prevents endless noise parsing. Default checksum/structural corruption fails visibly; explicit `corruption:'resync'` discards invalid whole packets and reports cumulative faults. It cannot reconstruct dropped samples or prove lossless continuity.

### Connector JSON

`ThinkGearConnectorBatch.messages` contains `{native,text,raw}` for each original CR-delimited JSON object. UTF-8 split boundaries, CRLF and empty delimiters are handled; the raw frame includes the object's CR delimiter, while an optional LF is counted framing whitespace. Native fields remain sparse:

| Field | Expected native content |
| --- | --- |
| `rawEeg` | Single native numeric EEG value; may be integer or floating point |
| `rawEegMulti` | Available `ch1`..`ch8` values, without fabricating missing channels |
| `poorSignalLevel`, `eSense` | Native signal quality and optional attention/meditation estimates |
| `eegPower` | Optional native bands; the socket document calls its final band `highGamma`, distinct from serial `midGamma` |
| `blinkStrength` | Native software-provided blink estimate when that connector supports it |
| `mentalEffort`, `familiarity` | Optional vendor beta outputs, not newly calculated/medical measures |
| Native response/extensions | Typed recording/session/user responses and unchanged JSON extensions |

No null-to-zero conversion, state carry-forward, automatic band relabelling or waveform resampling occurs. Expected known numeric/object fields are checked; unknown native fields remain JSON-typed. Unsafe integer values, nonfinite JSON, accessors, prototype keys and excessive JSON trees are rejected. A malformed response closes the owned connection.

Only **JSON TGSP** is implemented. Historical binary socket packets are different from the UART protocol and are not guessed from byte patterns. Old binary-transition behavior or Flash policy XML may fail framing/UTF-8 checks; no Flash policy request is sent. The host must verify a compatible JSON connector. The typed historical recording/user operations below are protocol coverage, not a promise that a particular TGC build implements them.

## Native configuration and recording/history tools

Direct serial: `api.connection().configure(command)` requires an explicit `hardware:{family:'tgam'|'tgem',firmware:...}` selection and at least one valid received packet. `encodeThinkGearCommand()` is separately available for inspection. All documented firmware 1.6 and 1.7 command page families are represented: mode, measurements/power/raw resolution, raw/marker, eSense, baud and the older module test page. **TGAM accepts only the documented 1.7 mode page**; module-only commands are rejected for it. No first-device/model/firmware probing or raw output enable is attempted automatically.

`sent:true,acknowledged:false` means only local transport acceptance. A mode/baud-changing command closes the owned link and returns `requiresReopen:true,baudRate`. Explicitly reopen at that rate, read a valid packet, then send any subsequent command. The library never claims it verified a new device configuration from an unacknowledged byte. `configurationGeneration` counts local writes; buffered packets can predate a non-baud command, so it is not an atomic hardware-format boundary. On the common handle, disconnect the old session before starting a new configured factory/connection; raw consumers must not run during native configuration.

Connector: `api.connection().call(method,params)` supplies typed parameters/results for all eleven non-authorization operations; authorization is the setup lifecycle:

| Method | Native operation/result |
| --- | --- |
| `configure` | `Json`/`EventListener` and raw-output selection; sent without native ACK |
| `startRecording` | Explicit native selection under `record`; sent without native ACK |
| `stopRecording` | Own locally initiated recording only; native stopped/session ID/file path response |
| `cancelRecording` | Own locally initiated recording only; native cancelled response |
| `recordEvent` | Explicit generic/question event data and optional native timestamp; sent without ACK |
| `getSessionIds` | Native session ID/start-time list or `null` |
| `getSession` | Selected native session ID/history rows, **EventListener mode required** |
| `getApplications` | Native application names or `null` |
| `setUser` | Explicit native name/optional ID; returned name/ID checked |
| `getUsers` | Native user list |
| `deleteUser` | Explicit name and ID; returned identity checked |

Application-scoped fields are injected from setup. Conflicting/extra request fields cannot retarget another application. Commands with no response report local `sent`, never “completed.” Native request/reply commands return `{acknowledged:true,reply:{native,text,raw},interleaved}`; live messages encountered before the reply remain in `interleaved`, with received-raw indices advanced. TGSP has no request IDs: only one request/reader can run, and timeout closes the socket rather than reusing ambiguous replies. No mutation is retried.

```js
const native = headset.api.connection();
const users = await native.call('getUsers', {});
await native.call('configure', { format: 'EventListener' });
const history = await native.call('getSession', {
  sessionId: explicitlySelectedSessionId,
});
consume(history.reply.native.data, history.interleaved);
```

Do not expose recording/user deletion/history indiscriminately through a remote server; the host explicitly allows commands for its authorized app/user/device context. Native app scoping does not prove the global service's wearer or exclusive recording ownership. Stop/cancel is permitted only after this connection initiated a recording, and still depends on the vendor service's actual behavior. Recording controls, events and `setUser` never run as a getter side effect.

History is returned by TGSP as one object, with no documented pagination. Configurable frame/JSON bounds can reject a large session; no truncated history is presented as complete. A returned `filePath` is on the connector host and is not automatically read or trusted as a file authorization. Event/history `time`/`timeStamp` units and epoch are not specified in the reviewed TGSP page and remain native numbers.

## Clocks, batching and workers

Neither route supplies a reliable per-sample acquisition clock or sequence counter. `receivedTimeMs` is transport receipt time; the raw index only counts received data. Sample rate remains undefined unless explicitly supplied. Model names, packet intervals, heartbeat rate and vendor estimates do not establish a common source clock. Complete packet loss may be invisible even when every received checksum passes.

`neuroSkyBatchToSignalBlock(batch,{channels,startTimeMs,clockId,allowUnverifiedContinuity:true})` creates new Float64 buffers in native **counts**. It requires a host-declared nominal rate and explicit host clock/anchor. Serial selects only `raw16` or `raw8`, never mixtures of their scales; decoder fault history rejects projection. Connector selects `rawEeg` or explicit `ch1`..`ch8`; missing selected channels fail instead of filling/resampling. This is an explicitly approximated received-order timeline, not measured UTC/LSL time. Keep that provenance and reset filters at known discontinuities. Existing [processing tools](../../../docs/start/RECIPES.md#streaming-signals) accept the new buffers.

Acquisition is pull-driven, with no background consumer or sample queue in the coordinator. Raw-only data defaults to 32 samples per batch; a telemetry/unknown/empty packet flushes immediately. Whole native packets/JSON objects are retained, so a packet may contribute more than the requested sample target. A batch also caps at 128 packets/messages and a configured byte budget (64 KiB serial, 1 MiB connector). One transport chunk is at most 64 KiB. Whole-operation deadline defaults to 15s, close to 2s; fragmented slow input does not reset the overall deadline. Defaults are configurable within explicit bounds.

The JSON line buffer grows only as needed, default maximum 64 KiB (configurable to 16 MiB); separate JSON limits cap depth 24, nodes65536, arrays16384 and object fields4096. Native request interleaving defaults to 64 messages plus its byte budget. Node TCP has its own bounded native read buffer; overflow/source errors close visibly. These caps are not a promise of total heap usage, source backpressure or gap-free hardware delivery.

Keep serial/socket reads, decoding and filtering together in a worker where the platform permits. User chooser/permission work stays with the appropriate UI. Modules have no DOM imports, and no function source is sent/evaluated as strings. Actual tests exercise a structural serial worker and a Node TCP acquisition/filtering worker, transferring owned buffers. A browser needs its actual Web Serial/worker support; Node requires the optional TCP helper or a host serial implementation.

`close()` cancels owned I/O and reports `forced`, `portClosed`, `partialBytes`, `nativeAcquisitionStopped:false` and `recordingMayContinue`. It never sends a fabricated global stop, disconnects another application or silently cancels recording. Stop/cancel your explicitly initiated recording before disconnect if required. A failed/uncertain close keeps the physical port quarantined until cleanup settles. Native acquisition/recording can outlive a socket close; a confirmed port close is not firmware/service completion proof.

## Evidence and remaining routes

26 focused core/common/codec/worker tests and five optional Node factory/actual TCP/worker tests pass. Checks cover all 65,536 signed 16 words, all 1,792 recognized single-byte code/value combinations, exact power/unsigned RR words, every maximum-frame split, checksum faults, opaque extended/unknown rows, UTF-8 splits, sparse metadata, native commands/history, explicit earlier authorization, snapshots, ownership, whole deadlines, byte bounds and cleanup. Sixteen existing BITalino regressions also pass after the shared serial extraction. Strict main and optional Node public consumers pass. The full suite was not rerun.

No physical NeuroSky headset/module, Bluetooth/USB radio, actual TGC installation, native TGCD/.NET/mobile SDK, recording file, calibrated waveform or sustained device throughput was validated. Native TGCD/.NET/mobile SDK wrappers and historical binary TGSP remain separate unimplemented routes; no binary/library or installer is shipped. These limits do not reduce raw/unknown data access on the implemented documented transports.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Brain activity (EEG) · Serial feed · Core · neuroskyDevice

`health-codec/local/neurosky` · [Type declarations](../../../dist/local/neurosky.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `neuroskyDevice('serial', { eeg: 'raw', events: 'telemetry' })` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('eeg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('eeg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('eeg', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof neuroskyDevice<'serial', {}>>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof neuroskyDevice>;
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
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to EEG and brain interfaces](../README.md#eeg-and-brain-interfaces) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
