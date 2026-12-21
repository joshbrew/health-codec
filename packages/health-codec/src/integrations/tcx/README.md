# TCXv2 finite file replay

<!-- generated overview -->

[All drivers](../README.md) / [Streams and recordings](../README.md#streams-and-recordings) · [Detailed guide](../../../docs/files/TCX.md) · [API reference and types](#api-reference-and-types)

**Replay a workout with its heart rate, speed or cadence.** Open a TCX activity export. The available measurements depend on what the recorder saved.

**External resources** · [TCX format](https://docs.fileformat.com/gis/tcx/) · [Xiaomi support](https://www.mi.com/global/support/faq/details/KA-703529/)

<details>
<summary>Supported formats and testing limits</summary>

Canonical TCXv2 recording file and finite device replay

Typed raw XML/activity/HR/cadence/power and EOF checks. Actual vendor export acceptance remains per producer.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read activity once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Activity · Recording or file · `tcxDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/files/TCX.md).

| Pass in | Where it comes from |
| --- | --- |
| `xml` | The exported XML data. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ xml })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { tcxDevice } from 'health-codec/files/tcx';

export async function runSensor({ xml }) {
  const sensor = tcxDevice();
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', xml);

    // Start task
    const result = await device.getActivity();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `activity`. Look for `kind`, `node`, `offset`. The connection closes after the read.

To try heart rate, change `device.getActivity()` to `device.getHeartRate()` in the task. Look under `result.data.heartRate`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `kind`, `node`, `offset` |
| Heart rate | `device.getHeartRate()` | `'heartRate'` | `result.data.heartRate` | `time`, `heartRateBpm`, `latitude`, `longitude`, `altitudeMeters` |
| Cadence | `device.getCadence()` | `'cadence'` | `result.data.cadence` | `time`, `heartRateBpm`, `latitude`, `longitude`, `altitudeMeters` |
| Speed | `device.getSpeed()` | `'speed'` | `result.data.speed` | `time`, `heartRateBpm`, `latitude`, `longitude`, `altitudeMeters` |
| Power | `device.getPower()` | `'power'` | `result.data.power` | `time`, `heartRateBpm`, `latitude`, `longitude`, `altitudeMeters` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `readTcx`, `readXml` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data?.kind, data?.node);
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
  for await (const reading of device.stream('activity')) {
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
const live = device.subscribe('activity', {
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

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `tcxDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[integration.json](integration.json) owns route pointers. [Common/native I/O and limits](../../../docs/files/TCX.md). [Primary schema and fixture evidence](source.json).

`tcxDevice` and `readTcx` import independently from `health-codec/files/tcx`. The common handle reuses the existing `files/health-xml.ts` reader; streams replay to finite EOF, getters return the first matching record, and exact raw point/metadata XML remains available. No second TCX schema/format,full XSD validator or proprietary Xiaomi archive decoder is introduced.

<!-- generated driver guide -->

## TCXv2 file replay

`health-codec/files/tcx` exports the existing canonical `readTcx` parser and `tcxDevice`, a finite common handle. The owned [route metadata](integration.json) points to the same parser used by `health-codec/files/health-xml` and the existing recording worker. This entry adds no second XML/record format, DOM, SDK, network fetch or worker download.

```js
import { createHealthApi } from 'health-codec/api';
import { tcxDevice } from 'health-codec/files/tcx';

const route = createHealthApi({
  route: tcxDevice({ maxBytes: 64 * 1024 * 1024 }),
}).device('route');
await route.start(file); // Blob, owned bytes, XML text, or your BinaryFileSource.
try {
  for await (const result of route.stream('activity', { signal })) {
    if (result.status === 'ok')
      await onRecord(result.data.activity, result.raw);
  }
} finally {
  await route.disconnect();
}
```

The host owns `file`, `signal`, callbacks and storage. A string is XML text, not a path/URL. `BinaryFileSource` provides `size` and `read(offset,length,signal)`; each request is at most 32 KiB and its returned bytes must be exact. Blob ranges stay on demand; byte/string parsing uses the canonical reader's snapshot/encoding behavior. Keep replay sources stable. The library does not close a caller-owned file backend or fetch an archive/schema.

Setup retains the input without reading/parsing it. Each getter replays from the beginning and returns its **first** matching record; a stream replays to natural EOF. Returning an iterator releases its lease, permitting another replay. One common scan may run at a time; a competing scan reports a busy source error. Disconnect aborts/fences delivery. A source that ignores cancellation keeps its lease until actual settlement, preventing overlapping restarts. Use the common coordinator's deadlines for bounded callers and honor signals in the underlying range source.

| Getter / stream | Successful common data | Raw |
| --- | --- | --- |
| `getActivity()` / `activity` | Original `FitnessXmlEvent` metadata or point | Same event |
| `getHeartRate()` / `heartRate` | `FitnessXmlPoint` with required `heartRateBpm` | Full source point event |
| `getCadence()` / `cadence` | Point with required core `cadencePerMinute` | Full source point event |
| `getSpeed()` / `speed` | Point with required recognized extension `speedMetersPerSecond` | Full source point event |
| `getPower()` / `power` | Point with required recognized extension `powerWatts` | Full source point event |

Configure no new sensor mapping: a getter returns `unsupported/field-unavailable` if its field is absent after checked EOF; its stream simply ends empty. Zero is retained rather than replaced. There is no sleep/raw PPG/HRV inference. `TcxRequest` accepts only `signal`; there is no hidden cursor or history/time filter. For a large file or several metrics, stream activity once and dispatch each point's available fields to your callbacks, rather than repeatedly rescanning the file.

Native `.api.readTcx(input,options)` and `.api.readXml(input,options)` remain available. Exact source time strings and UTC offsets are not converted to receipt times or epochs. Position, altitude, distance, core HR/cadence and recognized ActivityExtension/v2 Speed/Watts keep their existing field/unit meanings. `containerIndex` and `segmentIndex` retain original activity/course and track boundaries; do not flatten those implicitly. RunCadence and unfamiliar extensions retain their native raw XML rather than acquiring an inferred unit or cadence meaning.

`raw.node`, `raw.rawXml` and `raw.offset` contain the complete selected point/metadata subtree, not the entire enclosing document. Namespace URIs are resolved in nodes, while raw prefixes/text stay exact; a raw subtree can depend on declarations in its parent document. Native XML tools expose other structure when needed. This is a bounded projection reader, **not a full TCX XSD validator**. A finite stream completes only after the parser checks the final XML tail; an early getter or cancelled stream validates only the prefix it consumed. Already-delivered records are not retroactively a whole-document validity claim. Preserve/commit data accordingly when whole-file acceptance matters.

Default common limits:64 MiB input, 1 MiB token, depth 64,256attributes, 2million events, 256 KiB per selected subtree and 8192nodes per subtree. They can be explicitly changed within finite checked bounds. UTF-8 text is supported; element/attribute names use the existing engine's ASCII XML-name subset. DTD execution is not a device option; external entity/schema references are never fetched. XML errors are sanitized to code/offset. Parsing is linear in input/events plus bounded subtree work; no global route/history index is retained.

For threaded imports, existing `readRecordingInWorker(file,{format:'tcx',batchSize,onBatch,workerFactory})` from `health-codec/files/recording-worker` uses the same parser and acknowledges each bounded batch before granting more work. Supply the existing packaged worker or your own worker factory; no worker/backend starts from a TCX import. See [recording workers](../../../docs/files/FILES.md). The isolated TCX entry itself does not load the multi-format worker bundle. A host HTTP/socket server may register the same common handle with its own authentication and pinned file selection.

The synthetic reference combines activity and course tracks, missing sensors, zero position/cadence/speed/power, an explicit offset and an unknown extension. It passes independent validation against Garmin's [TCXv2](https://www8.garmin.com/xmlschemas/TrainingCenterDatabasev2.xsd) and [ActivityExtension/v2](https://www8.garmin.com/xmlschemas/ActivityExtensionv2.xsd) schemas. This does not turn the runtime projection into a full validator: for example, the native reader retains supplied numeric zero HR even though the XSD requires positive HR. Tests distinguish that preservation from XSD validity. No schemas or XML validation backend are bundled.

Xiaomi's [S5 46mm support page](https://www.mi.com/global/support/faq/details/KA-703529/) names TCX for My route export. A named route file is not a complete Mi Fitness account-health archive; actual Xiaomi capture/model/firmware/format acceptance remains untested. [Xiaomi model/access matrix](../../../docs/wearables/XIAOMI-FINAL.md), [primary source evidence](source.json).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · Recording or file · Core · tcxDevice

`health-codec/files/tcx` · [Type declarations](../../../dist/files/tcx.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `tcxDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', xml)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getHeartRate()` | `result.data.heartRate` |
| `await device.getCadence()` | `result.data.cadence` |
| `await device.getSpeed()` | `result.data.speed` |
| `await device.getPower()` | `result.data.power` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('activity', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('activity')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `readTcx`, `readXml` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof tcxDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  xml: Settings;
};
~~~

The typed function starts with `export async function runSensor({ xml }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof tcxDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getActivity']>;
type Reply = Awaited<ReturnType<Device['getActivity']>>;
type ActivityData = typeof result.data.activity;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'activity'
  | 'heartRate'
  | 'cadence'
  | 'speed'
  | 'power'
>['data'];

type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Streams and recordings](../README.md#streams-and-recordings) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
