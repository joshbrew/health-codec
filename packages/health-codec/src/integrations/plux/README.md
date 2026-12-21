# PLUX / biosignalsplux / OpenSignals

<!-- generated overview -->

[All drivers](../README.md) / [Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Detailed guide](../../../docs/biofeedback/PLUX.md) · [API reference and types](#api-reference-and-types)

**Read a live PLUX session or replay a recording.** Set up the supported PLUX SDK on the host and choose the sensors attached to each channel.

**External resources** · [PLUX API](https://www.downloads.plux.info/apis/PLUX-API-Python-Docs/classplux_1_1_signals_dev.html)

<details>
<summary>Supported formats and testing limits</summary>

Selected SDK1.10 live/replay and operator-configured LSL

Isolated native/common/control/server path checked. Stimulation, OpenSignals TCP framing and physical/vendor runtime acceptance gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read optical pulse (PPG) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Optical pulse (PPG) · Live or stored data · `pluxDevice`

#### Setup

**Node host** · `health-codec-node` requires Python 3.10+ and a matching PLUX SDK module.

[Find the connection settings and examples](../../../docs/biofeedback/PLUX.md).

| Pass in | Where it comes from |
| --- | --- |
| `metrics` | An array of the measurements you want to enable. `PluxMetricMap`. |
| `options` | Settings for this driver. Include `path`, `pythonPath`, `modulePath`, `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ metrics, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { pluxDevice } from 'health-codec-node/plux';

export async function runSensor({ metrics, options }) {
  const sensor = pluxDevice(metrics, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getPpg();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `ppg`. Look for `channels`, `baseFreq`, `clock`. The connection closes after the read.

To try brain activity (eeg), change `device.getPpg()` to `device.getEeg()` in the task. Look under `result.data.eeg`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Brain activity (EEG) | `device.getEeg()` | `'eeg'` | `result.data.eeg` | `channels`, `baseFreq`, `clock` |
| Muscle activity (EMG) | `device.getEmg()` | `'emg'` | `result.data.emg` | `channels`, `baseFreq`, `clock` |
| Heart electrical signal (ECG) | `device.getEcg()` | `'ecg'` | `result.data.ecg` | `channels`, `baseFreq`, `clock` |
| Eye movement (EOG) | `device.getEog()` | `'eog'` | `result.data.eog` | `channels`, `baseFreq`, `clock` |
| Optical pulse (PPG) | `device.getPpg()` | `'ppg'` | `result.data.ppg` | `channels`, `baseFreq`, `clock` |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `channels`, `baseFreq`, `clock` |
| Motion | `device.getAccelerometer()` | `'accelerometer'` | `result.data.accelerometer` | `channels`, `baseFreq`, `clock` |
| Pressure | `device.getPressure()` | `'pressure'` | `result.data.pressure` | `channels`, `baseFreq`, `clock` |
| Skin conductance (EDA) | `device.getEda()` | `'eda'` | `result.data.eda` | `channels`, `baseFreq`, `clock` |
| Temperature | `device.getTemperature()` | `'temperature'` | `result.data.temperature` | `channels`, `baseFreq`, `clock` |
| Oxygen saturation | `device.getOxygenSaturation()` | `'oxygenSaturation'` | `result.data.oxygenSaturation` | `channels`, `baseFreq`, `clock` |
| Respiration | `device.getRespiration()` | `'respiration'` | `result.data.respiration` | `channels`, `baseFreq`, `clock` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `length` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('setDOut', input)`, `device.command('setTime', input)`, `device.command('addSchedule', input)`, `device.command('deleteSchedule', input)`, `device.command('deleteAllSchedules')`, `device.command('deleteAllSessions')`, `device.command('stopSessionAcq')`, `device.command('reset')`, `device.command('start')`, `device.command('stop')`, `device.command('read')`, `device.command('describe')`, `device.command('getBattery')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `diagnostics`, `start`, `stop`, `startReplay`, `read`, `getProperties`, `getSensors`, `getBattery`, `getNumChannels`, `getTime`, `getSchedules`, `getSessions`, `getMemoryUsed`, `close`, `setDOut`, `setTime`, `addSchedule`, `deleteSchedule`, `deleteAllSchedules`, `deleteAllSessions`, `stopSessionAcq`, `reset` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('ppg', (data) => {
  console.log(data?.channels, data?.baseFreq);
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

#### Device commands

Request `describe` through the shared command API.

~~~js
const response = await device.command('describe');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `pluxDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Integration ID: `plux`. [Full guide](../../../docs/biofeedback/PLUX.md). [Machine-readable routes](integration.json).

- native: SDK1.10 isolated live/finite replay,eight explicit controls,typed native metadata,common terminal-reset lifecycle and authorized worker HTTP;parameter/stimulation/OpenSignals TCP and physical gates remain. Sources: [../../../../health-codec-node/src/integrations/plux/client.mjs](../../../../health-codec-node/src/integrations/plux/client.mjs), [../../../../health-codec-node/src/integrations/plux/bridge.py](../../../../health-codec-node/src/integrations/plux/bridge.py), [../../../../health-codec-node/src/integrations/plux/device.mjs](../../../../health-codec-node/src/integrations/plux/device.mjs), [../../../../health-codec-node/src/plux.d.ts](../../../../health-codec-node/src/plux.d.ts), [../../../../health-codec-node/src/transports/process/python/health_wire.py](../../../../health-codec-node/src/transports/process/python/health_wire.py), [../../../../health-codec-node/examples/plux-devices.mjs](../../../../health-codec-node/examples/plux-devices.mjs), [../../../../health-codec-node/src/integrations/plux/replay.py](../../../../health-codec-node/src/integrations/plux/replay.py), [../../../../health-codec-node/examples/plux-replay-devices.mjs](../../../../health-codec-node/examples/plux-replay-devices.mjs), [../../../../health-codec-node/src/integrations/plux/controls.mjs](../../../../health-codec-node/src/integrations/plux/controls.mjs), [../../../../health-codec-node/src/integrations/plux/controls.py](../../../../health-codec-node/src/integrations/plux/controls.py), [../../../../health-codec-node/examples/plux-control-devices.mjs](../../../../health-codec-node/examples/plux-control-devices.mjs). Imports: `health-codec-node/plux`, `health-codec-node/server`.
- native: existing LSL gateway usable with operator-configured OpenSignals streams; physical validation pending. Sources: [../../../../health-codec-node/src/integrations/lsl/native.mjs](../../../../health-codec-node/src/integrations/lsl/native.mjs), [../../../../health-codec-node/src/integrations/lsl/device.mjs](../../../../health-codec-node/src/integrations/lsl/device.mjs). Imports: `health-codec-node/api`.
- native: OpenSignals TCP expected configuration models only; stream/control implementation deferred pending framing verification. Sources: [opensignals/models.ts](opensignals/models.ts). Imports: No runnable route.

Canonical factory: `pluxDevice`,with mutually exclusive live `acquisition` or stored `replay`;native session is `.api.connection()`. Explicit control methods retain SDK-return receipts. Terminal reset disconnects the common handle. Imports are inert;SDK/runtime is supplied by the host. Physical acceptance remains pending.

<!-- generated driver guide -->

## PLUX / biosignalsplux / OpenSignals

PLUX products use different transport and SDK contracts. `health-codec-node/plux` now adds selected live acquisition and native inspection through the host-supplied biosignalsplux Python SDK. [BITalino](../../../docs/biofeedback/BITALINO.md) has a separate independent serial/RFCOMM/raw-byte client. The existing native LSL inlet can consume an explicitly enabled OpenSignals stream. OpenSignals TCP and vendor wearable APIs remain separate gated routes.

| Route | Implemented access | Remaining requirement |
| --- | --- | --- |
| BITalino original, 2.0, 5.2 | Typed local byte coordinator, CRC decoder, Web Serial adapter, common metric getters and optional raw TCP port | Physical model/firmware/transport validation |
| OpenSignals LSL | Existing isolated native LSL inlet, gateway and typed common `lslDevice` | Operator enables streaming; exact source selection and physical/OpenSignals validation |
| OpenSignals TCP/IP | Expected configuration/reply models and audited commands only | Verified real sample schema, stream framing and ownership-safe control contract |
| biosignalsplux native SDK | Isolated Python SDK process, SignalsDev/MemoryDev live acquisition, finite stored replay, raw callbacks, events, sensors, properties, battery and read-only memory metadata | Explicit matching Python/SDK/platform; physical validation, parameter/stimulation contracts remain |
| cardioBAN / respiBAN / muscleBAN | Vendor API request route documented | Vendor access and approved protocol/SDK contract |

## Direct native SDK

The public `health-codec-node/plux` import is inert. Supply absolute paths to an existing Python executable and exact `plux.pyd`/`plux.so`, including its matching ABI, architecture and companion libraries. Nothing discovers an interpreter, downloads binaries, installs a package or scans devices. Python>=3.10 is required by the adapter; the selected SDK must support that exact interpreter/platform. The audited current **SDK 1.10 Win64/CPython3.13** imports successfully in an isolated CPython3.13.5 test runtime. Other SDK/platform combinations need their own acceptance. Default expected version is 1.10; explicitly changing it does not establish compatibility.

```js
import { createHealthApi } from 'health-codec/api';
import { pluxDevice } from 'health-codec-node/plux';

const board = createHealthApi({
  board: pluxDevice(
    { ecg: [{ port: 3, channel: 0 }], events: true },
    {
      pythonPath,
      modulePath,
      path: selectedNativePath,
      source: { targetUserId, connectionId, deviceId, transport: 'native' },
      acquisition: {
        baseFreq: 1000,
        sources: [{ port: 3, freqDivisor: 2 }],
      },
      // expected: { uid: expectedNativeUid }, // recommended consistency guard
    },
  ),
}).device('board');
await board.start({});

try {
  const reading = await board.getEcg(); // typed data.ecg plus complete raw callback batch
  const native = await board.command('describe'); // SDK properties and sensor Map
} finally {
  await board.disconnect();
}
```

This example asserts that the host physically connected ECG to port3. It does not detect sensor identity from ADC values. Declared common families are ECG, EEG, EMG, EOG, PPG, NIRS, EDA, temperature, accelerometer, pressure, respiration and oxygen saturation; only selected keys generate getters. A label does not calculate that metric. In particular, raw RED/IR channels from an oximeter/fNIRS source are not derived clinical SpO₂, hemoglobin, oxygenation or calibrated optical density. Keep them labeled PPG/NIRS with native ADC counts unless the host supplies a validated interpretation. Use one multi-metric read to consume related columns from the same batch; independent getters consume successive native batches.

`.api.connection()` is the exact typed native session; `.api.stats()` and `.api.lastCloseResult` use the existing common coordinator. For lower-level lifecycle, use `connectPlux(options)`, then `start(acquisition)`, `read({maxFrames})`, `stop()` and `close()`. No vendor object is exposed across process boundaries; the session exposes the audited native operations explicitly. `pluxRequirements` describes the inert runtime boundary. [Owned modules and public types](../../../../health-codec-node/src/integrations/plux/README.md).

### Sources, samples and clocks

`start` preserves the requested source order. Within each source, selected `chMask` bits become ascending channel indices. Each source specifies `port`, `freqDivisor` (default 1), `nBits` (8 or 16, default 16) and `chMask` (default 1). Analog ports1–8 require mask1/channel 0. The official special-channel example uses port9/mask3 for RED and IR; other digital/internal port combinations remain device/firmware-specific and are validated by the SDK. Numeric adapter bounds are not device capability claims. `getNumChannels()` must match the configured tuple width before start succeeds.

Raw `samples:Uint16Array` retain **complete row-major SDK callback tuples**, including 8-bit ADC values; `sequences:BigUint64Array` retain exact nonnegative native counters. This is SDK callback data, not original radio/serial packets. Common channel views expose `values:Uint16Array`, `updated:Uint8Array`, the original sequences, column metadata and requested nominal rate. For a source divisor D, `updated` is 1 when native `sequence % D === 0`; intervening repeated native values remain present with 0. There is no interpolation, hidden decimation, calibration or voltage/unit conversion. Forward gaps, repeated counters and decreases become explicit discontinuity evidence; no guessed wrap/reset cause, fill or loss count is invented.

The sequence clock is `native-frame-sequence-no-utc`. `receivedTimeMs` is host batch-reply receipt, not sample capture time. SDK `Clock` objects retain their numeric source and exact native value. Scalar number/bigint/string clocks can also produce shared `HealthEvent` rows under the native clock namespace. Calendar-valued clocks, clockless calibration/state objects and unknown future events remain in `raw.events`; no guessed calendar-to-epoch conversion occurs. Native calendar DTOs preserve year through microsecond, fold and `utcOffsetSeconds:null` when the SDK datetime is naive. No local timezone or UTC is silently assigned.

### Native inspection and memory

| Session method | Expected result / limit |
| --- | --- |
| `getProperties()` | Native description, path, UID, encoded firmware/hardware bytes, productID and MemoryDev memorySize where supplied; additional native values retained |
| `getSensors()` | `ReadonlyMap<number, PluxSensor>` keyed by native port; class, color, interface type, serial/UID, hardware version, production timestamp, characteristics and calibration/measurement metadata |
| `getBattery()` | Native percentage; **-1 means charging**, not zero |
| `getNumChannels()` | Native acquisition tuple width; 0 when stopped |
| `getTime()` | MemoryDev native calendar fields; does not set the clock |
| `getSchedules()` | MemoryDev native schedule fields, start time, duration, base rate, sources, repeats, text and running status |
| `getSessions()` | MemoryDev, **stopped only**; native start/schedule dates, exact frame count, source/sensor/properties metadata, rate and text |
| `getMemoryUsed()` | MemoryDev, **stopped only**; native kBytes |

The adapter never auto-stops live acquisition to read SD metadata or replay a recording. Explicit controls below cover clock, digital output, single-session scheduling, deletion, internal recording stop and terminal reset. Generic parameter payloads and electrical stimulation remain outside this adapter. Unknown SDK metadata fields are retained within bounded native snapshots; unsupported values or oversized snapshots fail explicitly instead of being stringified.

### Explicit native controls

The [SignalsDev](https://www.downloads.plux.info/apis/PLUX-API-Python-Docs/classplux_1_1_signals_dev.html) and [MemoryDev](https://www.downloads.plux.info/apis/PLUX-API-Python-Docs/classplux_1_1_memory_dev.html) references define the native operations. All controls use the same SDK owner thread and single-operation lease. Nothing mutates a device merely by importing, connecting or reading metadata. Each successful control returns `{operation, sdkReturned:true, request, nativeResult}`. `request` records the normalized/native argument; `nativeResult` retains the SDK result, usually `null` for a Python `None` return. This is SDK-return evidence; it does not independently verify physical output, clock precision, recording cessation or durable storage. Writes are never automatically retried or rolled back after abort/deadline/error. A failed call can have partially committed; uncertain process cleanup retains the existing selected-path quarantine.

| Native method | Input and ownership policy |
| --- | --- |
| `setDOut(state)` | Boolean only; allowed during serialized live acquisition; no implicit restoration on close. Actual output behavior remains model-specific. |
| `setTime(calendar)` | MemoryDev, idle/drained, no running internal schedule; explicit calendar fields, offset `null`, fold0. No default host time or epoch conversion. |
| `addSchedule(schedule)` | MemoryDev, idle/drained, no running internal schedule; programs internal memory acquisition. Sources/rate/trigger are explicit; existing schedules are not silently replaced. |
| `deleteSchedule(startTime)` | MemoryDev, idle/drained; exactly one fresh nonrunning native schedule must match. Its original native datetime/trigger is passed to the SDK. |
| `deleteAllSchedules()` | Explicitly removes all schedules; MemoryDev, idle/drained, no running internal schedule. |
| `deleteAllSessions()` | Explicitly erases stored sessions; MemoryDev, idle/drained, no running internal schedule. |
| `stopSessionAcq()` | Explicit internal SD recording stop; distinct from live `stop()`. Can be serialized while live acquisition continues. |
| `reset()` | Idle/drained; MemoryDev also checks for running schedules. Resets SDK defaults/state, then bounded close makes the native handle terminal. Receipt includes the separate close report. |

Native calendar writes accept valid calendar fields directly and require zone-free wall time/fold0. They preserve requested microseconds without claiming the device stores that precision. Scheduling accepts a finite positive base rate through100000 Hz, including fractional rates; the SDK/model determines actual supported rates. The same rate validator now preserves fractional metadata for live/replay source layouts rather than rounding or rejecting it as an integer. These numeric bounds are wrapper limits, not model capability claims.

```js
// Explicitly stop and drain before an idle-only control.
await device.stop();
let remaining;
do {
  remaining = await device.read({ maxFrames: 4096 });
} while (remaining.bufferedFrames);
await device.setTime({
  year: 2026,
  month: 11,
  day: 3,
  hour: 4,
  minute: 5,
  second: 6,
  microsecond: 0,
  fold: 0,
  utcOffsetSeconds: null,
});
const receipt = await device.addSchedule({
  startTime: 1, // documented digital-input trigger
  duration: 30,
  baseFreq: 1000,
  sources: [{ port: 3 }],
  text: 'selected session',
});
```

`startTime` is exactly 1 for the documented input trigger or an explicit native calendar. Duration defaults to 0 seconds, meaning unlimited; the adapter accepts nonnegative uint32 seconds and the SDK applies device limits. Text is at most 70 Unicode codepoints; NUL, unpaired surrogates and truncation are rejected. Actual firmware encoding/storage limits still apply. SDK 1.10 exposes **`nSessions`**, whose audited default is 1, and `repeatPeriod`, whose default is 0. Writes currently support only those single-session defaults. The older public reference's `nRepeats` spelling is not an alias in this API; repeat modes are not inferred from a field's existence. Source ordering, masks, ADC widths and native metadata remain unchanged. See the older [schedule reference](https://www.downloads.plux.info/apis/PLUX-API-Python-Docs/classplux_1_1_schedule.html); the actual 1.10 SDK probe establishes the current field/default values.

An accepted schedule can start an internal acquisition after disconnect. Closing does not undo it or call `stopSessionAcq`, delete schedules, erase memory or restore outputs. Model/firmware limits such as schedule capacity remain SDK decisions. The fresh schedule checks are consistency guards, not atomic coordination with other processes. Generic `setParameter`/`getParameter` remain unavailable because the older documented string payloads and current SDK bindings lack a verified current binary I/O contract. `StimDev` is a separate vendor API and is not exposed as a guessed SignalsDev operation.

Common handles expose the eight control names via `command()`, plus `stop`, `read` and `start`. `read` returns one complete native batch, including clockless notices, so a host can drain before an idle control. Common pull stats count metric getter/stream pulls; native read commands drain that same ring directly. `start` uses the host-pinned acquisition or replay selection; remote callers cannot change SDK paths, source maps or participant identity. Control requests may carry the common AbortSignal; it is handled by the coordinator and is not forwarded into native calendar/schedule arguments. Unknown request fields are rejected.

```js
await board.command('stop');
let batch;
do {
  batch = (await board.command('read', { maxFrames: 4096 })).data;
} while (batch.bufferedFrames);
const written = await board.command('addSchedule', schedule);
await board.command('start'); // same pinned acquisition
```

`command('reset')` declares the shared [terminal command lifecycle](../../../docs/api/API.md#terminal-native-commands):after fulfillment, the common handle disconnects and returns to `setup-required`, while retaining the reset/close receipt. The next common `start()` creates a fresh native owner. A rejected reset keeps a healthy common session available. If using `.api.connection().reset()` directly, also disconnect the common handle before starting it again.

[The trusted control registration](../../../../health-codec-node/examples/plux-control-devices.mjs) opts into a selected command list. Existing read/replay examples do not suddenly expose writes. The example leaves bulk erasure and reset out of its allowlist; applications can expose the precise operations their host policy authorizes. The SDK owner and generic HTTP command receipts remain composable with application audit/persistence logic; no control log or health record is automatically uploaded or shared.

### Stored-session replay

Use the same native connection and batch reader. An explicit `MemoryDev` connection is required:

```js
const device = await connectPlux({
  ...nativeOptions,
  deviceClass: 'MemoryDev',
});

try {
  const sessions = await device.getSessions();
  const selected = sessions[selectedIndex]; // host/user chooses an actual header
  await device.startReplay(selected, { initialFrame: 0n });
  let batch;
  do {
    batch = await device.read({ maxFrames: 256 });
    await consume(batch); // consumer demand gates the next SDK callback batch
  } while (!batch.replay.ended);
} finally {
  await device.close();
}
```

`startReplay` prepares one exact native recording; it does not begin reading frames. Before readiness, the owner fetches fresh native session headers and requires exactly one matching `startTime`, base frequency, source ordering/divisors/width/mask and native `nFrames`. Missing, duplicate or changed headers reject `ownership` without closing a healthy connection. The original native Python datetime is passed to the SDK; no epoch conversion or reconstruction from the host timezone occurs. Metadata matching is a consistency check, not a content hash, cryptographic identity or protection against another process modifying the device during replay. An expected physical UID guard remains recommended. Local controls must be idle and prior live frames/events drained; replay does not stop/discard them automatically.

The first `read()` starts **one** SDK `replaySession(startTime, iniFrame)` call on the owner thread. Stored callbacks fill a preallocated bounded batch. At its frame or combined event limit, the callback sends that batch and blocks on consumer credit without making SDK calls. The next read releases the callback to continue the same replay call. Native events are not stitched by repeatedly restarting at guessed sequence boundaries. There is no JS polling loop, prefetch timer or active operation deadline between credited reads. The SDK's own native/device buffering and transport idle behavior remain outside these application limits and need physical/platform throughput acceptance.

`initialFrame` is an explicit native frame sequence, default 0. The wrapper accepts exact nonnegative number/bigint values through uint64; the selected native SDK validates its own accepted argument range. It is not a sample count, byte offset or promised arbitrary seek capability. Returned `sequences` retain the native counters, including gaps/repeats/resets. Partial downloads or resumed starting points are not relabeled as complete recordings. `session.nFrames` remains native header evidence; natural SDK return is not an independent integrity/count verification.

Replay batches retain the same typed `samples`, `sequences`, `acquisition`, freshness projection and discontinuities as live batches, with `clock:'stored-session-frame-sequence-no-utc'`. `replay` contains only `startTime`, `initialFrame`, `ended` and `cancelled`; the full selected header/sensor/calibration metadata is provided once by `startReplay()` and `diagnostics().replay.session`, rather than repeated in each Python pipe batch. `events` are historical `onSessionEvent` callbacks; `liveEvents` are real-time device notices dispatched during the download. Their origin is never merged. Unexpected real-time sample frames fault instead of being attributed to stored acquisition. A current disconnect is terminal; historical/unknown recorded event objects remain raw. Stored canonical event clocks include the session calendar in their namespace and do not alias live clocks.

Event pressure may flush fewer than the requested frame count, including zero-frame batches. Combined historical/live event snapshots share one aggregate value/byte budget. Final events are retained even when there are no final samples. `replay.ended:true, cancelled:false` means the SDK returned naturally. Repeated reads after EOF return empty ended batches without invoking replay again. A new replay may be prepared after the previous one ends. Empty recordings are supported when their header declares a supported source layout.

Between batches, `stop()` cancels replay by returning from the callback, then waits for the SDK replay call to return; it does not invoke SDK `stop()` inside a callback. `close()` uses the same cancellation before native close. Close reports now include `replayReturned` and `replayCancelled`; a prepared-but-never-started replay has no observed SDK return. Cancellation leaves SD content/schedules/internal recording untouched. Other SDK operations reject `busy` during prepared/incomplete replay. If a read is already pending, the normal one-operation lease applies; use the connection's AbortSignal or `close()` for a blocked native read. Abort/deadline/failed return can force process termination and quarantine the selected path. Unexpected pipe EOF also abandons a credited replay and closes after the native call returns. A nonresponsive native call can still prevent graceful cleanup; no successful replay/close is inferred after uncertain cleanup.

The common device workflow selects **either** `acquisition` or `replay`:

```js
const stored = createHealthApi({
  stored: pluxDevice(
    { ecg: [{ port: 3, channel: 0 }], events: true },
    {
      ...nativeOptions,
      source,
      replay: { session: selectedHeader, initialFrame: 0n }, // MemoryDev selected automatically
    },
  ),
}).device('stored');
await stored.start({});

try {
  for await (const reading of stored.stream('ecg')) await consume(reading);
} finally {
  await stored.disconnect();
}
```

The stream finishes at native EOF. It emits a final partial/event-containing batch and suppresses a completely empty EOF-only stream item. A getter at EOF returns an empty projection with the explicit raw replay end state. Normal stream return releases its consumer lease while keeping replay paused; another getter/stream resumes that same replay call. Explicit stop/disconnect cancels it. `describe` uses cached device properties and the selected stored sensor header during replay, with `sensorOrigin:'stored-session'`; outside replay it reports the live SDK inventory. It never interleaves a new SDK query into a paused callback. Native battery/other direct SDK reads remain `busy` until replay ends.

For a host registry, use [the replay registration](../../../../health-codec-node/examples/plux-replay-devices.mjs), a saved caller-selected session header encoded with the **existing** `encodeHealthWire`, and a host-owned `PLUX_SESSION_HEADER_PATH`. Decode it with `decodeHealthWire`; do not invent a JSON/bigint/date dialect. The fresh native header check still runs during actual setup. Bind the device path/header and `resourceKeys` on the server; the remote client cannot replace them. The example allows only `describe` as a remote command. Acquisition, stream return, resume, EOF, typed arrays, stored metadata and access policy are covered by the actual module-worker/HTTP fixture proof.

Known native events are `DigInUpdate`, `Disconnect`, `Sync`, `SchedChange`, `SensorTrack`, `CalibrationData`, `FrameData` and `DeviceState`. Narrow `event.recognized`, then `event.nativeType` for specific typed hints. Unknown future event names keep their public fields with `recognized:false`. A native disconnect is terminal. Event and sample queue overflow faults the producer; pending/unread buffered information may be unavailable after a terminal failure. This is not a durable/lossless recorder. SDK console text is discarded to protect binary stdout framing; structured native callback events and metadata are retained. Error codes deliberately omit vendor exception text.

### Threading, ownership and limits

PLUX documents the SDK as non-thread-safe. One process owner thread performs **all** SDK construction, calls, callback dispatch, stop and close. A separate stdin reader only queues commands; the adapter never races `interrupt` against loop entry/exit. The selected SDK receive timeout (default 250 ms, 10–1000 ms) lets the owner service commands during quiet acquisition. When stopped, it blocks on a command queue without a native polling loop. Node permits one pending operation; another rejects `busy` without interleaving calls.

Native callbacks fill a preallocated unsigned-sample/sequence ring (default 8192, max 65536 frames, at most 64 columns). Events have a separate bounded queue (default 256, max 4096). Replies are demand-driven (default min(256, ring), max 4096 frames); only selected batches and metric views are copied. Native snapshots have depth/value/byte bounds; the existing canonical `health-codec/rpc/wire` version 1 carries typed arrays, Maps, bytes, bigints and special floats. Four-byte little-endian pipe length is transport framing, not a new application schema. Default reply cap8 MiB, max 32 MiB; large metadata/batches can reach that cap before the ring limit. These limits do not constrain allocations inside the vendor SDK or provide a throughput benchmark.

`stop()` stops this owned live acquisition and retains unread frames/events. Restart rejects `busy` until they are drained. A clean close calls native stop when active, then close, and observes process exit. It reports `stopReturned`, `closeReturned`, `processExited` and `forced`; these are call/process evidence, not physical confirmation. **Internal SD recording is separate**, so every close reports `internalRecordingStopped:false`. Abort/deadline can kill a blocked native process; uncertain forced cleanup quarantines its normalized selected path in that Node isolate. An actual pre-device import/version failure permits corrected retry. A new host process must not treat the absence of an in-memory quarantine as evidence that hardware is idle.

Selected MAC/BTH/BLE spellings share a process-local lease. COM/USB aliases do not prove the same physical device and other processes/workers are not globally locked. USB selection may follow SDK adapter semantics; pin expected UID/product/version where possible. Expected metadata is a consistency guard, not cryptographic authentication. Prefer one controlled host owner and bind `resourceKeys` across HTTP sessions/workers. Native identity is not participant consent or Google Drive sharing permission.

### Worker and HTTP hosting

[Trusted registration](../../../../health-codec-node/examples/plux-devices.mjs) binds interpreter, SDK, native path, source and acquisition on the host. Start it with `startHealthDemoWorker({moduleUrl, ownerId, deviceIds:['sensor'], resourceKeys:{sensor:'physical-plux-1'}, sockets:false})` from `health-codec-node/server`. It composes the existing authenticated request/response interface and browser client with no new backend. Remote callers cannot supply executable paths or change sources. The registration explicitly allows `describe` and `getBattery`; arbitrary SDK execution/output controls are absent. Keep business persistence/consent in the host's existing `onReading` callback. See [server hosting](../../../../health-codec-node/README.md) and [BACKENDS.md](../../../docs/start/BACKENDS.md).

## OpenSignals through LSL

Enable the intended OpenSignals LSL outlet explicitly. Use the existing `lslDevice(['ecg',...])` from `health-codec-node/api` in an isolated native process, or the browser gateway client backed by that process. [BRIDGES.md](../../../docs/api/BRIDGES.md) describes native library discovery, precise source selectors, channel descriptors, clocks, process ownership and browser access; [LOCAL-API.md](../../../docs/api/LOCAL-API.md) describes common start/getters/streams. No new decoder is needed when OpenSignals has already produced a supported LSL format.

Metric labels are host-declared: a stream name does not prove which physical sensor/channel is present. Select exactly one authorized outlet using its UID and expected source metadata; ambiguous discovery must fail. Inspect advertised count, labels, units, nominal rate and XML metadata. The inlet preserves native timestamps, receipt metadata, correction evidence and string/int64 formats. Do not replace a source clock with receipt time or infer alignment between independent outlets. Source publication, OpenSignals filtering, sensor calibration and native hardware acquisition remain operator/vendor behavior.

The existing bounded inlet/session/gateway handles cancellation, pull backpressure and cleanup. Its real liblsl synthetic tests establish the transport, not PLUX hardware acceptance. An LSL subscription does not itself start or stop a PLUX device or own an OpenSignals acquisition. For deployment, bind allowed outlet identity and metrics in the host registry; ordinary task/Drive sharing does not authorize a raw biosignal outlet.

## TCP/IP audit and expected models

The official [OpenSignals TCP/IP manual](https://support.pluxbiosignals.com/wp-content/uploads/2021/12/OpenSignals_TCP_IP_Manual.pdf) is dated 2019-08-05. It describes a desktop TCP server and JSON replies `{returnCode, returnData}`. `returnCode` values 0..7 are modeled as success versus error; unknown native extension fields stay unknown. Device-list replies map IDs/MACs to names. Configuration models live in `src/integrations/plux/opensignals/models.ts`; these are source-level research contracts, **not a public callable TCP adapter**.

The expected configuration includes all documented fields: `deviceName`, `sensorChannels`, `deviceConnect`, `isBLE`, `digitalChannels`, `resolution`, `packetLoss`, `selected`, `digitalDir`, `activeChannels`, `samplingFreq`, `fwVersion`, `deviceType`, `labelChannels`, `smoothChannels`, `customChannels`, `hwVersion` and `productID`. `customChannels` retains its native three-element entries; labels/settings and native loss fields are not normalized into invented physical readings.

Audited command families are device listing/configuration, rate/channel selection, enable/disable, acquisition start/stop, version and digital output. There are two unresolved wire requirements:

- The official [sample client](https://github.com/pluxbiosignals/opensignals-samples/tree/master/TCP_IP) assumes each socket receive is one JSON document. TCP does not preserve those boundaries. The published materials do not provide enough verified streaming payload/framing detail to implement complete acquisition without guessing.
- The manual calls an output command `set_digital_output`, while the sample uses `set_digital_output_channel`. `start`/`stop` also apply globally to selected devices, so an adapter cannot treat them as private per-device actions without a verified exclusive acquisition lease.

Consequently no speculative JSON socket parser, framing rule, cross-device stop, polling loop or output command is enabled. The generic optional Node raw TCP port is a transport primitive, not evidence that the OpenSignals protocol is implemented. Real framed traces and the relevant OpenSignals version are needed before adding that client.

## Vendor SDK and wearable routes

The [official API index](https://support.pluxbiosignals.com/knowledge-base/official-plux-application-programming-interfaces-apis/) distinguishes biosignalsplux SDKs, BITalino APIs and wearable APIs available on request. Do not apply BITalino framing/commands to biosignalsplux, a BAN wearable or an arbitrary BLE characteristic. No vendor binary, SDK entitlement, private endpoint or mobile Classic Bluetooth shim is bundled.

The direct native adapter above owns the optional Python/SDK boundary. It does not implement BAN wearable APIs, arbitrary BLE characteristics or global OpenSignals controls. Those routes still need their exact approved wire/SDK contract and ownership rules.

## Validation

The current focused run passes **112 checks**:64 PLUX live/replay/control checks, 24 shared API/wire regressions, 21 existing common API lifecycle checks and 3 terminal-command checks. Strict core build and public Node consumer types pass. Control tests cover serialization, explicit calendars, single-session schedule fields, fractional rates, selector/running-state guards, abort/deadline, possible-commit failures, terminal reset and HTTP command allowlists. The fast-producer checks allow startup itself to observe overflow/schema faults; they still require the exact terminal error without overwrite.

The actual pinned vendor SDK 1.10 Win64/CPython3.13 imports in an isolated Python 3.13.5 runtime. Static control/replay/metadata declarations and inert Source/Schedule defaults, setters, fractional rate and Unicode text roundtrips were probed. No device was constructed, scanned, acquired or physically written by that probe. Acquisition/control/HTTP tests use an independent SDK-shaped fixture; they are not physical acceptance.

Fresh offline archives pass 145 public imports and 11HTTP hosts, including control allowlists and terminal reset, with zero optional vendor backends installed. All six archives exclude vendor binaries, runtimes and caches; credential and 80icon hash checks pass. [Machine-readable evidence](../../../evidence/coverage/plux-coverage.json) records the source pins, limits and package checks. No full500+test-suite rerun was performed.

The public [Python reference](https://www.downloads.plux.info/apis/PLUX-API-Python-Docs/index.html) identifies 1.8; [MemoryDev](https://www.downloads.plux.info/apis/PLUX-API-Python-Docs/classplux_1_1_memory_dev.html) documents the native memory/replay operations. Current field/method presence is cross-checked against the pinned [official examples and 1.10 binaries](https://github.com/pluxbiosignals/python-samples/tree/d31c8374400ae218454ec6f712080bb27d556cea). No vendor source, binary, companion DLL, interpreter or cache is redistributed. BITalino's independent 16-check/vector proof is separate. Physical PLUX devices, other SDK platforms, current parameter/stimulation contracts, gated wearable APIs and OpenSignals TCP remain unverified/deferred.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Optical pulse (PPG) · Live or stored data · Node · pluxDevice

`health-codec-node/plux` · [Type declarations](../../../../health-codec-node/src/plux.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `pluxDevice(metrics, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEeg()` | `result.data.eeg` |
| `await device.getEmg()` | `result.data.emg` |
| `await device.getEcg()` | `result.data.ecg` |
| `await device.getEog()` | `result.data.eog` |
| `await device.getPpg()` | `result.data.ppg` |
| `await device.getNirs()` | `result.data.nirs` |
| `await device.getAccelerometer()` | `result.data.accelerometer` |
| `await device.getPressure()` | `result.data.pressure` |
| `await device.getEda()` | `result.data.eda` |
| `await device.getTemperature()` | `result.data.temperature` |
| `await device.getOxygenSaturation()` | `result.data.oxygenSaturation` |
| `await device.getRespiration()` | `result.data.respiration` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('ppg', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('ppg')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('setDOut', input)` | Check `status` before using the command’s `data`. |
| `await device.command('setTime', input)` | Check `status` before using the command’s `data`. |
| `await device.command('addSchedule', input)` | Check `status` before using the command’s `data`. |
| `await device.command('deleteSchedule', input)` | Check `status` before using the command’s `data`. |
| `await device.command('deleteAllSchedules')` | Check `status` before using the command’s `data`. |
| `await device.command('deleteAllSessions')` | Check `status` before using the command’s `data`. |
| `await device.command('stopSessionAcq')` | Check `status` before using the command’s `data`. |
| `await device.command('reset')` | Check `status` before using the command’s `data`. |
| `await device.command('start')` | Check `status` before using the command’s `data`. |
| `await device.command('stop')` | Check `status` before using the command’s `data`. |
| `await device.command('read')` | Check `status` before using the command’s `data`. |
| `await device.command('describe')` | Check `status` before using the command’s `data`. |
| `await device.command('getBattery')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `diagnostics`, `start`, `stop`, `startReplay`, `read`, `getProperties`, `getSensors`, `getBattery`, `getNumChannels`, `getTime`, `getSchedules`, `getSessions`, `getMemoryUsed`, `close`, `setDOut`, `setTime`, `addSchedule`, `deleteSchedule`, `deleteAllSchedules`, `deleteAllSessions`, `stopSessionAcq`, `reset` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  metrics: Parameters<typeof pluxDevice>[0];
  options: Parameters<typeof pluxDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ metrics, options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof pluxDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getPpg']>;
type Reply = Awaited<ReturnType<Device['getPpg']>>;
type PpgData = typeof result.data.ppg;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'eeg'
  | 'emg'
  | 'ecg'
  | 'eog'
  | 'ppg'
  | 'nirs'
  | 'accelerometer'
  | 'pressure'
  | 'eda'
  | 'temperature'
  | 'oxygenSaturation'
  | 'respiration'
  | 'events'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Biosignals and biofeedback](../README.md#biosignals-and-biofeedback) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
