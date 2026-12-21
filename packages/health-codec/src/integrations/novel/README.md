# Novel recorded exports and embd analog application composition

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/NOVEL.md) · [API reference and types](#api-reference-and-types)

**Inspect insole load or pressure data.** Open a supported pedar or loadsol export. For a hardware feed, supply the documented adapter.

**External resources** · [pedar support](https://novel.de/support/pedar-support/) · [loadsol support](https://novel.de/support/loadsol-loadpad-support/)

<details>
<summary>Supported formats and testing limits</summary>

pedar/loadsol exports plus explicit embd-to-Phidget composition

Native file/common and synthetic composition checked. Direct Novel digital protocol and physical calibration acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run this command there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

### Choose a reading · App-supplied data · `novelAsciiDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/NOVEL.md).

| Pass in | Where it comes from |
| --- | --- |
| `profile` | The model or data format that matches the source. `NovelProfile`. |
| `mapping` | Match the channel names in your source to the readings you want. |
| `input` | The data or connection your app gives the driver. Include `source`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ profile, mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { novelAsciiDevice } from 'health-codec/local/novel';

export async function runSensor({ profile, mapping, input, metric, request }) {
  const sensor = novelAsciiDevice(profile, mapping, input);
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

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ profile, mapping, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Use the export’s insole layout. Keep pressure and force channels distinct and retain sample timing and sensor positions.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close` |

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

[API reference and types for `novelAsciiDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Owned code for pedar99+99 kPa ASC and explicitly declared loadsol iOS ASCII sensor/time columns. The public `health-codec/local/novel` entry works in browser/Node without a vendor runtime. Device factories are inert until setup opens a granted file input.

See [../../../NOVEL.md](../../../docs/motion/NOVEL.md) for expected native output types,clock separation,units,bounds,stream/worker/server examples and remaining vendor access. [integration.json](integration.json) points to the file/common/protocol implementation and shared bounded reader. Live Bluetooth/Wi-Fi/USB and current gated SDK access are not implemented by these recorded-export routes.

[NOVEL-LIVE.md](../../../docs/motion/NOVEL-LIVE.md) records digital contract gates and a tested
embd analog application recipe through the canonical Phidget factory.
The manifest points to that recipe/shared owner;no Novel radio decoder is added.

<!-- generated driver guide -->

## Novel pedar and loadsol recorded exports

[Current live-access review and embd analog composition](../../../docs/motion/NOVEL-LIVE.md). Direct Novel digital interfaces remain contract-gated; the recorded-file implementation below is unchanged.

Import `health-codec/local/novel`. This independent browser/Node implementation reads two explicitly selected export profiles and exposes the existing common device API. It adds no vendor runtime, native backend or download. [Coverage](../../../evidence/coverage/novel-coverage.json) and the [owned folder](README.md) record the implemented boundaries.

| Profile | Checked input | Common getters |
| --- | --- | --- |
| `pedar-asc-99` | Full left/right99 pressure ASC, kPa, mask lists and numeric column IDs | pressure, activity, profile |
| `loadsol-ios-ascii` | Four-header-line ASCII layout documented in iOS1.4.72; host declares the exact numeric column order | force, accelerometer when present, activity, profile |

These are recorded-file routes. Native Bluetooth/Wi-Fi, Studio/plidar binary files, calibration/control and private vendor SDKs are separate work. A new file extension alone does not establish compatibility with either profile. Current Studio pressure exports do not automatically qualify as the checked pedar ASC profile.

## pedar in a few lines

```ts
import { createHealthApi } from 'health-codec/api';
import { novelAsciiDevice } from 'health-codec/local/novel';

const board = createHealthApi({
  insoles: novelAsciiDevice(
    'pedar-asc-99',
    { pressure: true, activity: true, profile: true },
    {
      source: {
        targetUserId: 'owner',
        connectionId: 'recording',
        deviceId: 'selected-export',
        transport: 'novel-file',
      },
      open: () => selectedFile,
    },
  ), // granted File/Blob, Uint8Array or BinaryFileSource
}).device('insoles');

await board.start({});

try {
  const metadata = await board.getProfile(); // no cursor advancement
  for await (const result of board.stream('pressure')) {
    if (result.status === 'ok') {
      consume(result.data.pressure); //198 individually typed channel descriptions
      saveNative(result.raw.batch); // original header, rows and all numeric columns
    }
  }
} finally {
  await board.disconnect();
}
```

The checked pedar header contains file/date text, sensor description, native duration/frame interval/rate text, a kPa declaration, mask definition, all left IDs1..99, all right IDs1..99 and a `time[secs]` column followed by those198 IDs. Side and sensor ID are preserved in each `NovelColumn`; repeated numeric IDs across feet are not collapsed. Whitespace and trailing export delimiters remain in raw rows. Sensor pressure values are not removed when zero, negative, NaN or infinite; `finite` marks usable finite values without deciding physiological validity.

Each pressure channel references native time column0. Recorded time values are used directly, including gaps/repeated/decreasing values; header scanning rate does not reconstruct time. Header dates, sensor strings and timing fields remain strings. No subject/device authentication, UTC/timezone conversion, geometry lookup, pressure-to-force calculation, area integration, COP computation or gait interpretation occurs. Physical sensor geometry/area is absent from this ASC contract and explicitly reported as `geometry:'not-present'`.

This full99+99 profile rejects partial/reordered masks, other units, wrong channel IDs/counts and ragged/nonnumeric rows. Other valid Novel exports require separately verified profiles. Do not rename them to make this reader accept them.

## loadsol: keep each native timeline

The public iOS1.4.72 documentation describes a filename line, comment line, device/zone names line, units line and whitespace-separated numeric rows. Multiple sensors and phone acceleration can have separate time columns. The text headers contain spaces within names and units, so this implementation does not guess their column boundaries. Declare the exact ordered layout from the actual export; all numeric columns, including every time column, must be present.

```ts
const loadsol = createHealthApi({
  force: novelAsciiDevice(
    'loadsol-ios-ascii',
    { force: true, accelerometer: true, activity: true, profile: true },
    {
      source: {
        targetUserId: 'owner',
        connectionId: 'loadsol-recording',
        deviceId: 'selected-export',
        transport: 'novel-file',
      },
      open: () => selectedLoadsolFile,
      columns: [
        // illustrative single-force+phone export; match the real file
        { label: 'force time', kind: 'time', unit: 's' },
        {
          label: 'selected force',
          kind: 'force',
          unit: 'N',
          clockColumn: 0,
        },
        { label: 'phone time', kind: 'time', unit: 's' },
        {
          label: 'phone x',
          kind: 'accelerometer',
          unit: 'native-unspecified',
          clockColumn: 2,
          axis: 'x',
        },
        {
          label: 'phone y',
          kind: 'accelerometer',
          unit: 'native-unspecified',
          clockColumn: 2,
          axis: 'y',
        },
        {
          label: 'phone z',
          kind: 'accelerometer',
          unit: 'native-unspecified',
          clockColumn: 2,
          axis: 'z',
        },
      ],
    },
  ),
}).device('force');
await loadsol.start({});

try {
  const reading = await loadsol.getForce();
  consume(reading);
} finally {
  await loadsol.disconnect();
}
```

Force columns require declared Newtons; time columns require seconds. Motion units are host-declared from the actual export; `native-unspecified` avoids inventing a unit when the header/manual does not establish it. Optional `side` and `axis` describe the selected channel. Every non-time column must reference a valid time column using `clockColumn`. Additional numeric columns use `kind:'other'` and remain in activity/raw. Labels must be unique host labels; original vendor headers stay unchanged in `header.rawLines` and `header.native`. Profile explicitly reports `layoutProvenance:'host-declared'`.

Every signal channel has its **own** `times:Float64Array` and clock ID based on the referenced native time-column index. Separate clocks are not merged because their samples happen to occupy one exported row. Native component and total-force columns remain distinct; no automatic summing, sensor averaging, reordering, resampling or phone-to-insole clock alignment occurs. Declaring a schema is a host assertion: equal-width reordered columns, wrong units or incorrect sensor labels cannot be detected from numeric data alone. Recheck the actual export whenever acquisition/export settings change.

Period decimals and correctly grouped comma thousands are supported for this profile, as documented. Comma decimals, malformed thousands groups, hexadecimal numbers and overflowing decimal literals fail. Explicit sensor NaN/infinities and signed zero are retained. All time values must be finite. Numeric rows must have exactly the declared width; this route does not invent missing numeric positions from whitespace. The first four native lines and profile markers are checked; current loadsol-s/loadapp/Android/Studio exports need their own actual-file acceptance before claiming this profile matches them.

## Native outputs, lifecycle and bounds

`openNovelAscii(profile,input,options)` provides direct `metadata()`, `read()`, `closed` and `close()`. Common handles expose that same connection through `.api.connection()`, demand counters through `.api.stats()` and the close receipt through `.api.lastCloseResult`. There is one canonical native-tools property and no compatibility alias.

`NovelBatch` contains `header`, `rowStart`, `rows`, `columns`, `rawRows` and `done`. Each numeric column includes its descriptor, `Float64Array` values and a `Uint8Array finite` mask. `NovelSignal` selects the metric's columns and attaches their referenced native time arrays and `{kind:'device',unit:'s',clockId}`. Raw arrays and original text remain alongside the projection. `getActivity()` returns the complete batch. No events are inferred from force transitions or sensor samples.

Getter names and raw/profile types infer from the selected profile/mapping. A pedar handle does not offer `getForce()`. Loadsol setup requires a declared layout and fails if a requested metric is absent. All sensor getters share one exclusive advancing cursor; use activity/raw once and fan out a batch when several metrics are needed together. Profile reads do not consume a row. A finite stream stops at `done`; normal completion leaves the session available until explicit disconnect.

Both Novel and Moticon reuse one internal `src/files/text-lines.ts` reader. Defaults:256 MiB maximum file size, 64 KiB line/header/chunk, 128 rows/batch; Novel headers additionally permit at most 256 lines. Hard configuration maxima:8 GiB file, 1 MiB line/header/chunk, 1024 rows/batch and 512 declared loadsol columns. The pedar column count is fixed 199 including time. Memory follows one chunk/header/lookahead row and bounded batch. There is no whole-recording index, prefetch queue or idle timer. UTF-8, optional initial BOM, LF/CRLF and no-final-newline files are supported; no encoding/locale autodetection occurs.

Uint8Array inputs are snapshotted once; Blob/File and custom random-access `BinaryFileSource` inputs read bounded ranges. Per-range deadlines default 15s, max 300s; abort/close stop waiting and pass cancellation to the host source. Errors contain only codes/positions, excluding native header/row content. A custom source must honor cancellation. Its external file handle remains host-owned; the close receipt explicitly says `hostSourceClosed:false`. Raw metadata may contain participant information and is returned only as requested data, never logged automatically.

Browser module workers can parse granted Blob/File inputs directly. Node can register the same device definitions in the existing acquisition-worker HTTP/socket server, with fixed host-owned setup. Remote setup cannot replace the host file, source identity or declared layout. The existing health wire preserves typed arrays, NaN, infinities and signed zero. No separate Novel server runtime or backend installation is needed.

## Evidence and remaining access

25 new focused checks cover both profiles, clock separation, numeric grammar, schema snapshots, masks/units/counts, byte/chunk/BOM/CRLF boundaries, cancellation/deadlines, stream completion and authenticated worker HTTP.27 Moticon regressions and 45 common API regressions pass after sharing the reader. Browser Edge module-worker checks pass.

An unmodified public `pressuRe` pedar sample at commit `e8511653c7eb1492ffc17f3ae05edfaef9b471c8`, Git blob `8eb660d1b2b129e4f2fb3899b85893ebf14b877b`, matched all 299,495 numeric cells across 1,505 rows and 199 columns against a separate Python standard-library parser. The 198 pressure channels remain in original order. This is a research-export compatibility check, not device authentication or physical acceptance. No R package, vendor code, manual or recording is distributed with health-codec. Loadsol validation uses independently generated fixtures against the documented layout; no real loadsol recording has been validated yet.

Remaining: physical/current export acceptance, newer Studio/plidar/other vendor file profiles, partial masks, geometry/calibration files, FGT/COP/report formats, native Bluetooth/Wi-Fi/USB and licensed vendor SDK/control integration. Current vendor client-only SDK/manual routes remain approval-dependent. No cloud account, license or hardware is contacted by these parsers.

Primary references: [public pedar manual](https://www.novelusa.com/assets/pdf/manual_old/old/pedarX_v22_final.pdf) (export definitions, pp115–116; filenamev22, footer2011/version 20), [public loadsol1.4.72 manual](https://www.novelusa.com/assets/pdf/manual_old/old/loadsol%20manual%20v1.4.72_v2.pdf) (ASCII, pp51–52, December 2017), [pinned research sample and reader](https://github.com/cran/pressuRe/tree/e8511653c7eb1492ffc17f3ae05edfaef9b471c8), [current pedar support](https://novel.de/support/pedar-support/), [loadsol/loadpad support](https://novel.de/support/loadsol-loadpad-support/), [Studio support](https://novel.de/support/studio-support/), [current client access conditions](https://novelusa.com/support).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · App-supplied data · Core · novelAsciiDevice

`health-codec/local/novel` · [Type declarations](../../../dist/local/novel.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `novelAsciiDevice(profile, mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  profile: Parameters<typeof novelAsciiDevice>[0];
  mapping: Parameters<typeof novelAsciiDevice>[1];
  input: Parameters<typeof novelAsciiDevice>[2];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ profile, mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof novelAsciiDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
