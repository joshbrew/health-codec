# Moxy Rev A converter codec and owned serial/common route

<!-- generated overview -->

[All drivers](../README.md) / [Optical sensors and NIRS](../README.md#optical-sensors-and-nirs) · [Detailed guide](../../../docs/optical/MOXY-AUDIT.md) · [API reference and types](#api-reference-and-types)

**Collect muscle oxygen readings from a Moxy feed.** Use the supported Rev A converter and choose the sensor’s channel number and serial port.

**External resources** · [Moxy manual](https://my.moxymonitor.com/hubfs/Software/Moxy5%20Owners%20Manual-Rev%203.pdf)

<details>
<summary>Supported formats and testing limits</summary>

Selected Rev A converter serial feed and host TCP composition

Independent frame/common/browser/Node worker baseline checked. Broader ANT/BLE/runtime and physical acceptance remain.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read near-infrared measurements (NIRS) once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Wait for one batch](#wait-for-a-batch) · [Collect repeated batches](#record-numeric-samples-in-batches) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Near-infrared measurements (NIRS) · Live serial · `moxyDevice`

#### Setup

[Find the connection settings and examples](../../../docs/optical/MOXY-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `channel` | The channel number assigned to this sensor. `number`. |
| `input` | The data or connection your app gives the driver. Include `source`. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Call it from your Connect button with `await runSensor({ channel, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { moxyDevice } from 'health-codec/local/moxy';

export async function runSensor({ channel, input }) {
  const sensor = moxyDevice(channel, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getNirs();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `nirs`. Look for `validity`, `channel`, `clock`. The connection closes after the read.

**No data?** Check the port, baud rate and firmware. Close any serial monitor that is using this port.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Near-infrared measurements (NIRS) | `device.getNirs()` | `'nirs'` | `result.data.nirs` | `validity`, `channel`, `clock`, `thb`, `smo2` |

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
const live = device.subscribe('nirs', (data) => {
  console.log(data?.validity, data?.channel);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Wait for a batch

Use this to collect one group of samples and stop. `batchSize` counts samples per channel. Once the first sample arrives, `maxWaitMs` allows up to one second for the rest. The last group can be shorter.

**Near-infrared measurements (NIRS)** · Record a single sensor’s displayed oxygen percentage using the host receipt clock. Preserve the complete reading for the raw values and display range flags.

~~~js
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 10,
  maxWaitMs: 1000,

  select(data, reading) {
    return {
      clockId: 'host-receipt',
      timeMs: reading.receivedTimeMs,
      key: 'smo2',
      unit: data.smo2.unit,
      value: data.smo2.value,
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
const recording = device.record('nirs', {
  capacity: 4096,
  batchSize: 10,
  maxWaitMs: 1000,

  select(data, reading) {
    return {
      clockId: 'host-receipt',
      timeMs: reading.receivedTimeMs,
      key: 'smo2',
      unit: data.smo2.unit,
      value: data.smo2.value,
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
  for await (const reading of device.stream('nirs')) {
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
const live = device.subscribe('nirs', {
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

[API reference and types for `moxyDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

See [integration.json](integration.json) for owned files and routes, [../../../MOXY.md](../../../docs/optical/MOXY.md) for the public contract and [../../../MOXY-AUDIT.md](../../../docs/optical/MOXY-AUDIT.md) for final source/model/resource limits.

This folder owns the bounded Rev A codec, native connection, session types and canonical common factory. Shared byte-session/serial/pull tools supply ownership, deadlines and lifecycle; optional worker/HTTP/TCP composition does not force a backend install. Selected converter baseline3/3 complete;overall partial/contract-gated for direct radio/stored/cloud/native-export routes. No physical/current model acceptance,old device-decoder dependency or vendor backend is required.

<!-- generated driver guide -->

## Moxy: selected converter baseline 3/3

The independent Rev A converter codec, owned native/common route and final source/model/resource audit are complete. **Overall Moxy remains partial/contract-gated**, not a claim that every generation, radio mode, stored export or cloud API is implemented. [MOXY.md](../../../docs/optical/MOXY.md) is the canonical developer workflow; [moxy-final-audit.json](../../../evidence/audits/moxy-final-audit.json) records the checked scope and outstanding contracts. Physical/current firmware acceptance stays priority 1, last.

| Route or model boundary | Implemented scope / remaining evidence |
| --- | --- |
| ANT Analog Manual Rev A converter | Independent20-byte envelope, channels1..15, raw8-byte pages; explicit profile1/page1 tHb/SmO2 projection. |
| Native/common converter acquisition | `connectMoxy`, `moxyDevice`, `getNirs`, stream and raw `.api.connection().read()`; host-pinned source/channel and exclusive shared ownership. |
| Browser/worker serial | Existing explicit Web Serial facade; actual module-worker structural peer verified. Authorized physical port/electrical settings and current hardware remain priority 1. |
| Optional Node TCP/worker HTTP | Host-approved byte tunnel, authenticated request/response and exact typed arrays verified. No assertion of native Moxy Wi-Fi; no backend dependency in core. |
| Other converter profiles/pages | Every native byte retained. No extra ANT+ sports profile decoder, rate, identity or loss-counter inference. |
| Moxy5 direct BLE | Current owner's manual confirms BLE/app workflows, but does not supply complete service/characteristic/page/control contracts. Not implemented; need exact model/firmware, bytes, acknowledgments and lifecycle vectors. |
| Current stored measurements / Settings / Portal | No stored-record/cloud endpoint/auth/share schema inferred from an app workflow. Versioned records, ownership, clocks, missing/status and export samples required. |
| Historical direct USB / CSV | Pinned original GoldenCheetah source inspected only. No engineering/download/erase commands, CSV parser, current-year insertion, timezone guess, row sorting or segment deletion adopted. Exact old model/protocol/time/column/sentinel contract required. |
| Raw ANT / full ANT+ acquisition | Existing generic ANT framing is separate. No network key, licensed profile/channel negotiation or inferred Moxy model support bundled. |
| Analog output / raw optical signals | No analog DAQ/calibration integration or raw detector/PPG access inferred from processed tHb/SmO2. Separate documented acquisition contracts required. |
| FIT / third-party receivers | Existing generic file/receiver routes are separate capabilities, not a new Moxy firmware/developer-field export acceptance claim. |

The manufacturer's [Moxy5 owner's manual Rev3](https://my.moxymonitor.com/hubfs/Software/Moxy5%20Owners%20Manual-Rev%203.pdf), PDF pages3, 7and8, separately describes relative tHb and configurable update modes. It does not attest the Rev A converter's current firmware compatibility or fill in its wire sentinels. `thb.unit:null` therefore remains; no fixed cadence or clinical concentration conversion is added. Marketing pages and historical generations have different hardware descriptions, so a vendor name is not a universal model selector.

The Rev A framing source remains pinned by digest in the step 1 audit. The current owner's manual, manufacturer Settings/device pages and pinned historical USB implementation are context-specific sources, not interchangeable wire specifications. No vendor code, PDF, firmware, license key, account credentials or downloaded backend is distributed by this increment.

The resource sweep confirms one20-byte decoder buffer, at most 15assignments, one bounded copied input chunk (64 KiB default, 1 MiB maximum), one reader, no retained output history and no background reads/per-frame worker creation. This describes owned buffers and control flow, not a whole-process heap or physical-throughput guarantee. Common unrelated-frame skipping is bounded; native reads preserve all frames in arrival order. Host receipt clocks and local accepted-frame indices stay distinct from sensor clocks and radio-loss detection.

Three new regressions supplement the 33codec/session checks: a full1 MiB chunk yields52428complete frames plus one completed suffix frame with the next chunk's clock; oversized input fails before decoding; unsettled readiness/read operations force bounded cleanup and late completion neither emits data nor releases quarantine. Existing100000-frame codec, 4096-frame browser/common and actual TCP/threaded HTTP proofs remain synthetic. Strict public hints, registry, archive and isolated install checks cover the published entry boundaries. No physical signal, account, medical interpretation, total-RAM measurement or throughput guarantee is claimed.

Remaining routes are tracked as explicit contract follow-ups; they do not block completion of the selected converter baseline. Priority 7 advances to Artinis, then NIRx.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Near-infrared measurements (NIRS) · Live serial · Core · moxyDevice

`health-codec/local/moxy` · [Type declarations](../../../dist/local/moxy.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `moxyDevice(channel, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getNirs()` | `result.data.nirs` |
| `device.subscribe('nirs', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('nirs')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.record('nirs', options)` | A `Recording`. Set `batchSize` in samples per channel. Use the example’s conversion settings for this format. |
| `await recording.getBatch(n)` | The next unread `SampleBatch`. A final batch can be short. After the recording drains, the next call returns `undefined` or throws on failure. |
| `recording.batches(n)` | An async iterator with its own position. Each batch includes `timestampsMs`, `channels`, `count`, `missed`. |
| `await recording.stop()` | An end report after the last callback finishes. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  channel: Parameters<typeof moxyDevice>[0];
  input: Parameters<typeof moxyDevice>[1];
};
~~~

The typed function starts with `export async function runSensor({ channel, input }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof moxyDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getNirs']>;
type Reply = Awaited<ReturnType<Device['getNirs']>>;
type NirsData = typeof result.data.nirs;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
type Recorder = ReturnType<Device['record']>;
type NextBatch = Awaited<ReturnType<Recorder['getBatch']>>;
~~~

[Back to Optical sensors and NIRS](../README.md#optical-sensors-and-nirs) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
