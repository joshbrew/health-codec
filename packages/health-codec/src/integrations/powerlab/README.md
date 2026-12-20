# ADInstruments PowerLab / LabChart8 COM

<!-- generated overview -->

[Driver directory](../README.md#biosignals-and-biofeedback) · [API reference and types](#api-reference-and-types) · [Guide](../../../docs/biofeedback/POWERLAB.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Read a range of samples from a LabChart document.** Select the document, channels and range. The Windows option needs a licensed LabChart installation.

<details>
<summary>Supported formats and testing limits</summary>

Host-mapped LabChart document/ranges and optional Windows COM process

Synthetic Python/COM/worker proof and unavailable-runtime gate. Licensed LabChart, real documents and hardware acceptance pending.

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | LabChart recording · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | LabChart recording · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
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

### Choose a reading · LabChart recording · `labChartSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/biofeedback/POWERLAB.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `options` | Settings for this driver. |
| `setup` | Choose the LabChart recording that your reader should open. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { labChartSourceDevice } from 'health-codec/local/powerlab';

export async function runSensor({ mapping, options, setup, metric, request }) {
  const sensor = labChartSourceDevice(mapping, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, setup, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select the document, record, channels and range. Keep the LabChart channel units and sample intervals with each segment.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `getEvents`, `inspect`, `getRecordLength`, `getRecordSecsPerTick`, `getChannelData`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `labChartSourceDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · LabChart recording · Node · labChartDevice</summary>

### Choose a reading · LabChart recording · `labChartDevice`

#### Setup

**Node host** · `health-codec-node` requires Windows Python 3.10–3.15 with pywin32==312 and a running licensed LabChart 8.

[Find the connection settings and examples](../../../docs/biofeedback/POWERLAB.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. |
| `options` | Settings for this driver. Include `source`, `pythonExecutable`, `documentFullName`, `recordNumber`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { labChartDevice } from 'health-codec-node/powerlab';

export async function runSensor({ mapping, options, metric, request }) {
  const sensor = labChartDevice(mapping, options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, options, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select the document, record, channels and range. Keep the LabChart channel units and sample intervals with each segment.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `stats`, `close`, `read`, `getEvents`, `inspect`, `getRecordLength`, `getRecordSecsPerTick`, `getChannelData` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Inspect the active mapping

Use the returned names when choosing a metric. This prints the available operations and the fields in one successful response.

~~~js
console.log(device.capabilities());
const item = await device.read(metric, request);
if (item.status !== 'ok') throw item;
const value = Object.values(item.data)[0];
console.log(value && typeof value === 'object' ? Object.keys(value) : value);
~~~

#### Subscribe to readings

Choose `metric` from the active stream list. Use the driver’s query as `request`, or `undefined` if none is required. The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(
  metric,
  (data) => {
    console.log(data);
    return ++count < 10;
  },
  request,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

const pending = [];
let count = 0;

try {
  for await (const reading of device.stream(metric, request)) {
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

Check `device.capabilities().stream.includes('events')` before selecting a device event feed. `onError` reports a failure. `onStop` reports completion, a requested stop or an error. These callbacks belong to the reader.

~~~js
if (!device.capabilities().stream.includes(metric)) {
  throw new Error('Select an enabled stream');
}

let count = 0;
const live = device.subscribe(metric, {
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
}, request);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `labChartDevice`](#api-2)

</details>

<!-- end overview -->

Owned typed LabChart8 COM read route and host-source projection. [integration.json](integration.json) records exact protocol/source pointers. [../../../POWERLAB.md](../../../docs/biofeedback/POWERLAB.md) owns method signatures,index conventions,callback schemas,raw/projection types,setup and acceptance limits.

- `types.ts`: original document properties,range request/result,Float64 reads and seven callback names.
- `device.ts`: immutable explicit metric mapping,common getters,per-route raw type hints and canonical comment events.
- `health-codec-node/src/integrations/powerlab/client.mjs`: explicit isolated interpreter,source lease,bounded canonical framing/deadlines/close.
- `health-codec-node/src/integrations/powerlab/bridge.py`: one STA owner,existing-object attachment and strictly read-only verified operations.

Native application/SDK/driver/runtime installations are external. No vendor code,binary,SDK,pywin32 or Python runtime is redistributed or downloaded by the package. This is not a direct PowerLab USB driver,Lightning output API or native ADICHT decoder.

<!-- generated driver guide -->

## PowerLab data through LabChart 8 COM

`health-codec-node/powerlab` provides a read-only connection to an **already-running Windows LabChart 8 application and an explicitly selected, already-open saved document**. It reads source graph channels and optional basic callbacks. `health-codec/local/powerlab` contains the typed host-source/common getter layer for Node or a browser gateway, with no runtime dependency.

This route does not implement a direct PowerLab USB driver, the Simple Data File SDK, a native ADICHT decoder or a LabChart Lightning data-output API. LabChart graph data can include calculations/processing; it is not labelled raw ADC data. The implementation follows the specific public vendor examples linked below. Actual licensed LabChart/version/PowerLab compatibility remains unverified.

## Minimal setup

Prepare the source outside this adapter: run a licensed/registered LabChart 8, open and save the intended document, configure the acquisition and ensure the selected record exists. The bridge attaches with `GetActiveObject('ADIChart.Application')`; it does not create an application, open a document or choose a different active tab. It retains the selected document reference and checks its `FullName` around reads.

Native prerequisites are an explicitly selected existing Windows Python 3.10–3.15 executable and host-installed **pywin32==312**. Install those only for this chosen route; importing either JavaScript entry starts or installs nothing. Event subscription also needs the source's registered COM type information and pywin32's normal generated-class cache. No source registration or global runtime installation is performed by health-codec.

```js
import { createHealthApi } from 'health-codec/api';
import { labChartDevice } from 'health-codec-node/powerlab';

const board = createHealthApi({
  board: labChartDevice(
    {
      ppg: [
        {
          channelNumber: 1,
          label: 'Host-selected PPG',
          unit: 'configured-unit',
        },
      ],
      emg: [{ channelNumber: 2, label: 'Host-selected EMG' }],
    },
    {
      pythonExecutable: 'C:/path/to/python.exe',
      documentFullName: 'C:/records/session.adicht',
      recordNumber: 1,
      source: {
        targetUserId: 'owner',
        connectionId: 'selected-record',
        deviceId: 'selected-document',
        transport: 'labchart-com',
      },
    },
  ),
}).device('board');

await board.start({});
const ppg = await board.getPpg();
const native = await board.api.connection().getChannelData({
  channelNumber: 2,
  recordNumber: 1,
  startTick: 1,
  tickCount: 100,
});
await board.disconnect();
```

Channel/record numbers in this example are host selections, not detected sensor meanings. Adjust the unit to the actual graph, or omit it when unknown. Supported metric names are EEG, ECG, EOG, EMG, PPG, EDA, temperature, pressure, blood pressure, respiration, heart rate, HRV, oxygen saturation, NIRS and accelerometer. Each maps to explicit channel numbers; no filtering, HRV calculation, axis interpretation, wavelength or physiological sensor identity is inferred. Only declared getters appear in capabilities/types. Optional/dynamic mappings cannot promise absent getters.

`labChartSourceDevice(mapping,{connect, events?})` wraps an already-owned `LabChartConnection` supplied by your host. Its `.api.connection()` retains the exact concrete connection type and any additional native methods. This supports browser-side projection of an authorized gateway's data; it does not provide browser-native COM.

## Verified native method and property boundary

The vendor's examples mix **one-based numbers** with **zero-based indices**. This adapter keeps each verified convention explicit. It never sends arbitrary method names, macros, selections, settings, sampling commands or physical outputs.

| Public native handle                                                  | Source call / expected I/O                                                                                                                                  |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `inspect()`                                                           | `{FullName:string, Name:string, NumberOfChannels:number, NumberOfRecords:number, IsSampling:boolean}` from original COM properties                          |
| `getRecordLength(recordNumber)`                                       | `GetRecordLength(oneBasedRecordNumber)` → nonnegative integer tick length                                                                                   |
| `getRecordSecsPerTick(recordIndex)`                                   | `GetRecordSecsPerTick(zeroBasedRecordIndex)` → positive finite seconds per tick                                                                             |
| `getChannelData({channelNumber, recordNumber, startTick, tickCount})` | `GetChannelData(0, oneBasedChannel, oneBasedRecord, oneBasedStartTick, tickCount)` → `{request:{dataType:0,...}, result:number[]}`                          |
| `read()`                                                              | One aggregate cursor page for all selected channels, or null for an idle follow-record source; finite exhaustion closes the helper and throws code `closed` |
| `getEvents()`                                                         | `{kind:'events', source, enabled, events:[{name, sequence, args}]}`; disabled capture returns `enabled:false` and an empty queue                            |
| `stats()`                                                             | Local `{calls, receivedBytes, stderrBytes, closed, processExited}` counters; no source values or diagnostic text                                            |
| `close()`                                                             | `{forced, processExited, eventSinkClosed, applicationClosed:false, acquisitionStopped:false}`                                                               |

`.descriptor` holds the checked initial document properties, initial record length in `snapshotTicks`, Python version, pywin32 version and event-subscription flag. `.lastFailure` holds a sanitized `LabChartError`; an original numeric COM HRESULT is retained as `.hresult` when available. The final close report also retains optional `{failure:{code,hresult?}}`;after common teardown inspect `.api.lastCloseResult` for that diagnostic because the live `.api.connection()` guard rejects a closed session. No native exception message, path or participant text is copied into error messages. Incidental backend stdout is discarded; stderr is drained/count-only and not retained/logged.

The fixed `GetChannelData` mode 0 is the exact call used in the official Python example. Those examples do not establish its complete unit/scaling/resampling semantics across all channel types. The original numeric return sequence is retained; it is not relabelled voltage, raw ADC counts, unfiltered samples or one value per base tick. Other data-mode values are not guessed.

The C# example explicitly uses recordNumber−1 for `GetRecordSecsPerTick`, while `GetRecordLength` and `GetChannelData` use record numbers. This source pin is not proof that every current installation behaves identically. Real source/type-library conformance is still required. `GetChannelName`, `GetUnits`, `GetRecordStartDate`, selection/data-pad/advanced event APIs and source controls need their actual current signatures before adding typed wrappers; method-name discovery alone is not treated as an I/O specification.

## Exact common waveform and raw shapes

An aggregate native reading contains:

```ts
const waveform = {
  kind: 'waveform',
  source,
  documentBefore,
  documentAfter,
  recordNumber,
  startTick,
  tickCount,
  secondsPerTick,
  mode: 'record-snapshot', // or 'follow-record'
  done,
  channels: [
    {
      channelNumber,
      values,
      raw: {
        request: {
          dataType: 0,
          channelNumber,
          recordNumber,
          startTick,
          tickCount,
        },
        result,
      },
    },
  ],
};
```

`result` preserves the original post-pywin32 numeric return order, including NaN, infinity and signed zero. `values` is its owned float64 representation, checked against every original numeric result. Python COM VARIANT/VARTYPE wrappers are not serialized as SDK objects. Unexpected nonnumeric values are rejected rather than coerced to zero or a string. Native return length can differ from requested tick count and remains visible.

A successful common getter returns `data.ppg`/`data.eeg`/etc with:

```ts
const ppg = {
  metric: 'ppg',
  source,
  recordNumber,
  requestedTickRange: { startTick, tickCount },
  secondsPerTick,
  valueGrid: 'native-COM-return-order',
  acquisitionTime: 'not-provided',
  done,
  channels: [{ channelNumber, label, unit, values }],
};
```

The getter's `raw` is the complete native aggregate reading, including unselected channels, both original document snapshots and every exact native request/result. Per-getter/stream declarations retain their actual raw type: waveform calls expose `LabChartReading`, events expose `LabChartEventReading`. There is one application wire representation, the existing canonical graph wire v1; float64/IEEE values and raw arrays survive gateway/HTTP transport.

`secondsPerTick` is the native record's base-tick metadata. It is not presented as per-channel sample rate, absolute acquisition time, filter provenance or proof of atomic multi-channel sampling. Host receipt time in the common API remains separate. Channel-rate/decimation/calculation and timing semantics need the actual source configuration. `requestedTickRange` is a request coordinate range, not a generated sample-index array.

## Finite snapshots and appended data

Default `mode:'record-snapshot'` fixes the selected record's length at attachment. `startTick` defaults to 1; `ticksPerRead` defaults to 256. Each page requests the next bounded tick interval from every configured channel, preserving the source's original numeric returns. The cursor advances by requested ticks, not returned array length. `done:true` marks the last page of that pinned extent; later source appends are outside that snapshot. A later native read closes/releases the helper and throws `closed`. The existing common API reports native failure status `source-error` with sanitized code `closed`; it does not invent a second EOF envelope in application data.

`mode:'follow-record'` reads appended ticks from the same pinned record. With no new ticks, native `read()` returns null and the shared common pull mechanism backs off from 10ms to 250ms. There is no background data poll while the common reader is idle. A false `IsSampling` does not imply permanent exhaustion: the application may append later. Close explicitly when finished.

Record/document replacement, shrinking record lengths and detected mid-page channel-count/record-count contraction fail the session. New records are not automatically followed. The source's `OnStartSamplingBlock` notification occurs before the new block is included in `NumberOfRecords`; do not infer a valid next-record cursor solely from that callback. A different target record or document requires fresh setup. Metadata checks do not detect every edit/rename/reprocessing operation or establish authenticated hardware/subject identity.

All metric getters/streams share one exclusive cursor, and native operations share a single request guard. Sequential getters advance that cursor. Use one aggregate/native pipeline when all modalities from the same page are needed. Concurrent calls return `busy`; there is no hidden request queue, reconnect or retry.

## Optional native callbacks

Pass literal `events:true` to subscribe and add the common `getEvents` handle. Without it, no event sink or message-pump timer runs. A dynamic boolean cannot statically promise that getter. The opt-in event owner services its COM apartment at bounded wait intervals while remaining the only thread that touches COM objects. The stdin thread reads only canonical framed commands.

| Native callback         | Published args / treatment                                                                                            |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `OnStartSampling`       | normally no args; raw lifecycle notification                                                                          |
| `OnStartSamplingBlock`  | normally no args; before the record-count update                                                                      |
| `OnNewSamples`          | official examples differ: no args, or a native new-count value; retained verbatim, never used as a replacement cursor |
| `OnFinishSamplingBlock` | normally no args; raw lifecycle notification                                                                          |
| `OnFinishSampling`      | normally no args; does not automatically stop an adapter/graph                                                        |
| `OnSelectionChange`     | normally no args; raw UI/source notification                                                                          |
| `OnCommentAdded`        | `[text, channelIndex, blockIndex, tickIndex]`; original text and native coordinates retained                          |

The native queue retains original primitive args and a local monotonic callback sequence. This sequence is delivery order, not device time. Additional primitive args are retained rather than assigned a guessed meaning; unsupported object-valued args fail explicitly. Only a correctly shaped comment callback with integer native block/tick coordinates becomes a canonical `HealthEvent`:

```ts
const event = {
  clock: {
    kind: 'device',
    value: tickIndex,
    unit: 'labchart-record-tick',
    clockId:
      'labchart-native-block:<JSON owner/connection/device/native-block tuple>',
  },
  code: { system: 'adinstruments:labchart-event', value: 'OnCommentAdded' },
  channel: channelIndex,
};
```

No zero/one-based conversion is guessed for callback indices, and no UTC/receipt clock is substituted. Clockless notifications remain raw. The full event reading, including original comment text and all other callbacks, is the common getter's `raw`; `data.events` is the shared `HealthEventBatch<LabChartNativeEvent>`: `{data:{events:[...]}, raw:[...native callbacks], done:false}`. Its canonical rows contain only clock-bearing comments; `done:false` does not assert an end for this ongoing callback source. Advanced registered digital/guideline/event-data callbacks and historical comment enumeration are not implemented by this basic subscription.

## Bounds, threading and cleanup

| Setting                                | Default / accepted bound                                                        |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| selected channels                      | explicit,1..64 unique one-based channel numbers, each≤1024                      |
| record number/start tick               | explicit record/default start 1; positive signed32-bit range                    |
| ticks per page                         | 256,1..4096                                                                     |
| aggregate returned numeric values      | 16384 maximum; selected channel count×page ticks must fit the configured budget |
| buffered callbacks                     | 256,1..1024                                                                     |
| buffered callback args/text accounting | 1MiB,4096..1MiB                                                                 |
| callback args/string                   | at most8 primitive args; strings≤4096 Unicode code points                       |
| startup/whole native call deadline     | 5000ms,1..300000ms                                                              |
| helper close deadline                  | 2000ms,1..30000ms                                                               |
| framed command/response                | 64KiB /8MiB                                                                     |

One isolated Python process owns one COM STA and all its references/calls. Data reads are performed only on that owner. A multi-channel page reuses one checked before/after metadata transaction rather than repeating all document queries for every channel. No full waveform history is cached in JavaScript. Optional callbacks have a count/byte-bounded queue; overflow terminates the session with `capacity`, instead of silently dropping logs. These limits do not constrain LabChart's own native allocation or certify complete physical acquisition.

Native calls can block in COM. Whole-call deadlines/abort bound the JavaScript request and close the owned helper; after the close deadline it is terminated if necessary. `forced` describes termination, `processExited` reports observed exit, and in-module document leases remain held until actual exit even if a bounded close report returns first. The lease guard is local to the loaded Node module;multiple independent workers/processes require host coordination or an explicitly shared acquisition service. Event-sink release is reported separately. Graceful shutdown avoids CPython's buffered-stdin daemon-thread lock by using an owned unbuffered pipe and ending its reader after the close command.

The bridge never calls `Quit`, document `Close`, `StartSampling`, `StopSampling`, source saving/opening, macros, selections, settings, output or stimulation commands. Releasing the owned sink/references/helper does not close the application or stop its acquisition. Retrying/reopening after a failed read is a new explicit host decision.

## Your server and business logic

Register the device in a trusted `createDevices(context)` module and use the existing [authenticated worker/HTTP/socket server](../../../docs/api/SERVER.md). The [shipped registration example](../../../../health-codec-node/examples/powerlab-devices.mjs) reads `LABCHART_PYTHON` and `LABCHART_DOCUMENT` from host configuration and uses `context.source(...)` to retain the authorized server owner. Edit channel meanings, record and mode there; remote setup cannot substitute executable arguments, document paths or channel lists.

The existing acquisition worker keeps host decode/request work off the server/UI thread, while the COM process owns the blocking native calls. Browser clients consume common getters over `health-codec/api/remote`; no Python, pywin32, COM library or vendor SDK is installed in the browser/core package. Native tools stay on the trusted host's `.api.connection()` and are not implicitly published as remote commands. A custom REST/socket handler can authorize its own bounded range request and pass it to `getChannelData`, using the existing canonical wire encoder for the result.

`pythonArgs` is an optional trusted interpreter/launcher configuration for the host; it is passed as an argument array without a shell. It is not a remote request field. Credentials/source permission policy belong to the host service. LabChart's running-object selection is a user/session COM boundary, not a login/refresh-token API or patient identity assertion.

## Validation and remaining coverage

24 focused checks pass: 8 core/common/event checks, 15 actual isolated Python helper tests with synthetic COM objects, and 1 acquisition-worker/authenticated-HTTP proof. Public core/native positive and negative type consumers pass. The actual browser module-worker proof preserves float64, NaN/infinity/signed zero, raw native ranges, comment clocks and clockless callback data. No broad historical suite was rerun.

An isolated temporary pywin32==312 test installation also exercised the real Windows `GetActiveObject` path. This machine has no registered/running LabChart instance; it correctly returned `backend-missing` with numeric HRESULT −2147221005, without launching an application. That is an unavailable-source gate, not a successful licensed data/acquisition test. The temporary runtime is excluded from all package archives.

Remaining work includes licensed/current LabChart8/PowerLab model/platform and sustained throughput validation; actual registered type-library signatures for more data/metadata/clock/advanced event/control tools; direct PowerLab hardware access; native ADICHT/Simple File SDK and export readers; and a separately verified Lightning output/export route. The official Lightning Device SDK connects acquisition hardware **into** Lightning; its public plugin examples are not treated as a general output API for PowerLab recordings.

[powerlab-coverage.json](../../../evidence/coverage/powerlab-coverage.json) owns the exact method/property/callback inventory, source pins, validation evidence and remaining gates. The source pointers are in [src/integrations/powerlab](README.md). No vendor code, PDF, SDK, runtime, driver or logo is redistributed; the README icon is original representative artwork.

Sources:

- [Vendor integration guide](https://www.adinstruments.com/support/knowledge-base/using-labchart-8-matlab-python-and-other-software).
- [Official LabChart8Scripts, pinned commit d8f4e790](https://github.com/adinstruments/LabChart8Scripts/tree/d8f4e790e2f2f06e84bfb058a20a518900f38c18):Python dynamic-guideline read calls, basic event example, C# record-index call, and VBScript event boundary. No source-writing example commands were reproduced in the bridge.
- [Official Lightning Device SDK](https://github.com/adinstruments/LightningDeviceSDK), audited tree a4d91422488a88b1829541f2a91faa3d146a8d7e:input-device integration boundary.
- [pywin32==312 package and platform requirements](https://pypi.org/project/pywin32/312/);[pywin32 GetActiveObject/WithEvents source](https://github.com/mhammond/pywin32/blob/main/com/win32com/client/__init__.py).
- [Vendor export options](https://www.adinstruments.com/support/knowledge-base/can-multiple-labchart-files-be-batch-exported-different-file-format);[Lightning import/export boundary](https://www.adinstruments.com/support/knowledge-base/how-do-i-import-and-export-labchart-lightning).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · LabChart recording · Core · labChartSourceDevice

`health-codec/local/powerlab` · [Type declarations](../../../dist/local/powerlab.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `labChartSourceDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `getEvents`, `inspect`, `getRecordLength`, `getRecordSecsPerTick`, `getChannelData`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof labChartSourceDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  mapping: Parameters<typeof labChartSourceDevice>[0];
  options: Parameters<typeof labChartSourceDevice>[1];
  setup: Settings;
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, setup, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof labChartSourceDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · LabChart recording · Node · labChartDevice</summary>

`health-codec-node/powerlab` · [Type declarations](../../../../health-codec-node/src/powerlab.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `labChartDevice(mapping, options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `stats`, `close`, `read`, `getEvents`, `inspect`, `getRecordLength`, `getRecordSecsPerTick`, `getChannelData` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof labChartDevice>[0];
  options: Parameters<typeof labChartDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, options, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof labChartDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>
