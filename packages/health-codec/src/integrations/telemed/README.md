# TELEMED native channel/RF/IQ playback and optional DLL file inspection

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/TELEMED.md) · [API reference and types](#api-reference-and-types)

**Review recorded ultrasound channels and signal samples.** Provide a supported CH0001, RF or I/Q recording and its channel settings.

**External resources** · [Telemed research tools](https://pcultrasound.com/research/research_tools/)

<details>
<summary>Supported formats and testing limits</summary>

CH0001 channel-RF and selected RF/IQ recordings plus native-wrapper inspection

Independent file/common/Node inspection baseline checked. Live DLL/COM/Android acquisition requires a separate approved implementation and physical acceptance.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Imaging](#setup) | Recording or file · Core | Read, subscribe, save messages |
| [Imaging](#option-1) | Recording or file · Core | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read imaging once](#connect-and-read-once). Check the console for the result.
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

### Imaging · Recording or file · `telemedChannelDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/imaging/TELEMED.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. `TelemedChannelDeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { telemedChannelDevice } from 'health-codec/files/telemed';

export async function runSensor({ input, setup }) {
  const sensor = telemedChannelDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getImaging();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `imaging`. Look for `unit`, `samples`, `header`. The connection closes after the read.

To try profile or device status, change `device.getImaging()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `unit`, `samples`, `header`, `kind`, `index` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `format`, `native`, `frames`, `headerBytes`, `frameBytes` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `readFrame`, `seek`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('imaging', (data) => {
  console.log(data?.unit, data?.samples);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. Save large frames one at a time to limit memory. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('imaging')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 1) {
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
const live = device.subscribe('imaging', {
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
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `telemedChannelDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Imaging · Recording or file · Core · telemedRfDevice</summary>

### Imaging · Recording or file · `telemedRfDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/imaging/TELEMED.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. `TelemedRfDeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { telemedRfDevice } from 'health-codec/files/telemed';

export async function runSensor({ input, setup }) {
  const sensor = telemedRfDevice(input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getImaging();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `imaging`. Look for `unit`, `samples`, `header`. The connection closes after the read.

To try profile or device status, change `device.getImaging()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `unit`, `samples`, `header`, `kind`, `index` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `format`, `fileBytes`, `prefixBytes`, `rawPrefix`, `firstFrame` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `readFrame`, `seek`, `stats`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('imaging', (data) => {
  console.log(data?.unit, data?.samples);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

To switch signals, choose another enabled stream name from the table and use its fields. Stop the first reader before switching on a shared connection.

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. Save large frames one at a time to limit memory. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('imaging')) {
    if (reading.status !== 'ok') throw reading;
    pending.push(reading);

    if (pending.length === 1) {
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
const live = device.subscribe('imaging', {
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
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `telemedRfDevice`](#api-2)

</details>

<!-- end overview -->

<img src="../../../assets/icons/serial.svg" width="28" height="28" alt="Native channel-RF recording protocol">

[Guide](../../../docs/imaging/TELEMED.md) · [manifest](integration.json) · [source/version pins](source.json) · [provenance](NOTICE.md).

**Selected recording/inspection baseline3/3 complete;overall partial:** CH0001 native channel-RF recordings. `channel-types.ts` owns complete expected metadata/recording/getter shapes, `channel-codec.ts` owns exact native byte layout/bounds, `channel-reader.ts` owns lazy range access and the shared owned-file lifecycle, and `channel-device.ts` supplies familiar imaging/profile getters and finite streams. All raw tables/scalars, complete metadata bytes and signed16 payloads remain accessible;no source clock is invented.

[Beamformed RF/IQ](../../../docs/imaging/TELEMED-RF.md) is implemented separately by `rf-types.ts`, `rf-codec.ts`, `rf-reader.ts` and `rf-device.ts`; `file-input.ts` shares exact range/endian checks with the channel route. Per-frame native headers, planar I/Q, unsigned row times and exact byte EOF remain intact. [RF pins](rf-source.json) supplement the immutable channel/source manifest. [Native-wrapper workflow/inspection/final audit](../../../docs/imaging/TELEMED-NATIVE-AUDIT.md) is complete;live native access remains unimplemented. The optional Node inspector verifies bounded PE/export/hash metadata without loading a DLL. Public research DLL wrappers,Windows COM,Android UsgfwA,Echo Wave automation and B-to-Lines are separate version/dependency/workflow boundaries. Full SDK access remains under the manufacturer's NDA/password terms. No scanner,COM/DLL,GUI,installer or external source code is opened by this entry.

<!-- generated driver guide -->

## TELEMED channel-RF files and separate SDK routes

**Priority 9 / ultrasound / TELEMED: selected recording/inspection baseline 3/3 complete; overall partial.** The channel route in `health-codec/files/telemed` reads native `CH0001` channel-RF recordings with their complete header, geometry/channel/pulse tables and signed 16 sample payloads. It is independent browser JavaScript with no SDK, DLL, COM, MATLAB, Python or GPU runtime. [Owned folder](README.md) · [source/version pins](source.json) · [step 1 audit](../../../evidence/audits/telemed-channel-audit.json) · [candidate queue](../../../docs/imaging/ULTRASOUND.md).

```js
import { openTelemedChannel } from 'health-codec/files/telemed';

const recording = await openTelemedChannel(selectedFile);
const r = await recording.read();
if (r.frame) {
  console.log(r.header.native, r.frame.shape);
  console.log(r.frame.samples); // Int16Array,native counts,beam/channel/sample-fast.
  console.log(r.frame.raw); // Complete independently owned frame bytes.
}
await recording.close();
```

`selectedFile` is an explicit Blob/File, Uint8Array or structural `BinaryFileSource`; a path, URL or scanner identifier is never inferred. Blob/custom range sources read the 54-byte prefix and the remaining bounded metadata during setup, then exactly one payload per demand. Array input is snapshotted once after its file size is checked; use Blob/range input for large recordings. No decoded recording, playback timer, background poller or frame history is created.

[Beamformed RF/IQ recordings](../../../docs/imaging/TELEMED-RF.md) are also implemented: RF0001/2/3/4 and explicit untagged RF, with changing per-frame metadata, planar I/Q and preserved unsigned native times. This page describes the separate CH0001 contract. [RF step 2 audit](../../../evidence/audits/telemed-rf-audit.json).

[Native-wrapper workflow and inspection audit](../../../docs/imaging/TELEMED-NATIVE-AUDIT.md) closes step 3. Live DLL/COM/Android acquisition remains unimplemented; the optional Node tool inspects bytes without loading the DLL. [Final audit](../../../evidence/audits/telemed-final-audit.json).

## Familiar handles and concrete native hints

```js
import { createHealthApi } from 'health-codec/api';
import { telemedChannelDevice } from 'health-codec/files/telemed';

const api = createHealthApi({
  scan: telemedChannelDevice({
    open: ({ file }, signal) => ({ input: file }),
  }),
});
const scan = await api.device('scan').start({ file: selectedFile });
const profile = await scan.getProfile(); // Header only;does not consume a frame.
const image = await scan.getImaging(); // One next channel-RF frame.
if (image.status === 'ok' && image.data.imaging) {
  console.log(image.data.imaging.samples, image.raw.header.native.pulseIndices);
}
await scan.disconnect();
```

`stream('imaging')` advances only on consumer demand and finishes after the checked last frame; zero-frame recordings produce an explicit null/done reading. Common `raw` retains the complete native reading with header, frame payload and done status. There are no unsupported heart-rate/sleep/scanner-control methods. Concrete opener/setup and custom source tools remain typed: `scan.api.connection().api.source().yourTool()` retains the selected source's extra methods.

Native `.api.connection()` offers `read`, `readFrame(index)`, `seek(index)`, `header`, `stats` and `close`. Positional reads do not alter the sequential cursor; seek allows0..frameCount including EOF. Repeated EOF reads do not request data again. `api.headerBytes()` returns a copy of the retained header bytes; `api.lastCloseResult` keeps cleanup confirmation after close. The selected input source is available only while the owner remains open. If the opener owns an external file/socket handle, return `{input,close}`; direct already-supplied custom sources remain host-owned.

## Exact CH0001 metadata and storage

The public Channel Data Viewer1.0.1 MATLAB loader and RF Data Control II2.2.6 C++ writer establish this selected file contract. The six-byte `CH0001` tag is followed by twelve little-endian signed 32 native words:

| Native field | Meaning / treatment |
| --- | --- |
| `flag` | 0 custom/no optional beam-vector tail; 1 tail present; unknown values rejected |
| `sampling_period` | Native sample interval in ns; zero stays unknown |
| `BeamsPerFrame` | Per-frame beam axis |
| `SamplesPerChannel` | Samples per channel; fastest axis |
| `ChannelsPerBeam` | Recorded channel axis; no missing channels synthesized |
| `SampleBitCount` | Selected contract supports16-bit signed storage; other widths rejected |
| `FrameSize` | Payload bytes, required to equal beams×channels×samples×2 |
| `SubFramesNumber` | Native metadata count; not silently converted into another sample axis |
| `SubBeamsNumber` | Native metadata count for pulse tables |
| `SubFrameIndex` | Native first-recorded subframe index, retained verbatim |
| `number_of_frames_to_record` | Declared recording count; strict whole-file length check |
| `aperture_size` | Native active-mask table length |

All following native words are preserved as signed 32 typed arrays:

| Table | Count and source order |
| --- | --- |
| `mask_of_active_channels` | `aperture_size` words; no boolean coercion |
| `apertureRecords` | `BeamsPerFrame` records of 5 words:index, x, y, angle, dummy-channel count |
| `channelRecords` | `ChannelsPerBeam` records of 4 words:index, x, y, angle |
| `pulseIndices` | 2×channels×beams×subbeams×subframes words; channel-fast pairs, then subbeam, beam, subframe |
| `Start_Depth` | Only flag1:one signed 32 RF-window start index in samples |
| `beamRecords` | Only flag1:subframe/beam-major triples of x, y, angle |

The MATLAB loader labels positions in microns and angles in radians after dividing raw angle words by 1,000,000. This API preserves the raw position/angle words without projection, rotation or rounding. Dummy counts and negative coordinates are retained. For pulse pairs, MATLAB names the words start/end indices while the C++ writer emits raw LowPart/HighPart words from its descriptor. Both words remain intact; they are not combined into an invented int64 timestamp or assigned an unsupported physical unit.

`header.raw` preserves the entire native header including magic and every table word. Header/native descriptors and shape tuples are frozen; returned typed arrays remain mutable. Treat shared header metadata as read-only while using the recording; it is decoded once and referenced by subsequent frames. It is not reparsed after caller edits. The validated scalar layout/cursor stays fixed.

Per-frame output has `index`, byte `offset`, `header`, `kind:'channel-rf'`, `unit:'native-digital-counts'`, `order:'beam-channel-sample'`, `shape:[beams,channels,samples]`, `samples` and `raw`. A contiguous channel row starts at `(beam*channels+channel)*samples`. Source order matches the manufacturer's MATLAB reshape `[samples,channels,beams,frames]` memory order. Compound/subbeam metadata is not automatically reconstructed into images or merged across frames.

On little-endian hosts `samples` is a view of the owned raw payload buffer; big-endian hosts decode into a separate Int16Array. No source frame timestamp exists in this selected file contract. File names, frame indices, sample periods, pulse words and common API receipt time are not substituted for one. There is no beamforming, scan conversion, filtering, calibration, voltage scaling, zero filling or probe/model identification from a file name.

## Bounds, ownership and cleanup

Expected metadata/frame/whole-file sizes use bigint arithmetic before allocation or numeric offsets. Whole-file size must equal exact header bytes plus declared frames×frame bytes; partial recordings and trailing bytes fail rather than being silently accepted. Source fields are checked as native nonnegative scalar counts, while table contents and optional signed start depth are retained verbatim. Unknown signatures/bit widths do not trigger an automatic fallback parser. No SDK is opened to repair a file.

| Option | Default | Maximum |
| --- | --- | --- |
| `maxFileBytes` | 8 GiB | 1TiB |
| `maxFrameBytes` | 128 MiB | 256 MiB |
| `maxHeaderBytes` | 16 MiB | 64 MiB |
| `maxFrames` | 1,000,000 | 10,000,000 |
| `timeoutMs` | 15s per whole operation | 300s |
| `closeTimeoutMs` | 2s cleanup confirmation | 30s |

Native metadata arrays additionally occupy less than one header-sized allocation; header parsing can temporarily retain input/header copies. These are explicit buffer bounds, not exact engine heap measurements. Array input may keep its original backing alongside the input snapshot; large files should use bounded range/Blob reads. Caller-retained frame histories remain caller-controlled. There is no internal frame cache. Run large file work in a worker to keep the interface responsive.

The canonical owned-file lifecycle enforces open/read/seek deadlines, abort, late-opener cleanup and idempotent close. One reader owns the source at a time; concurrent reads reject `busy` without closing the active read. Invalid indices reject before I/O. A canceled late read cannot advance the cursor or deliver a frame. Stalled I/O/cleanup returns `forced:true` after the confirmation budget; this does not pretend the external handle acknowledged close. Source exceptions are sanitized without paths/sensor bytes. Returned frame buffers remain usable after close.

The existing acquisition-worker HTTP/socket server can wrap the same definition. Its independent payload/node limits and serialization costs also apply; large channel frames are not a claim of zero-copy network streaming. The synthetic HTTP check verifies header/sample/raw value preservation and authorized access, not full-size scanner throughput. Native views and raw payload buffers are serialized separately across the generic wire.

## Product/version boundaries and remaining work

| Route | Current state |
| --- | --- |
| CH0001 channel recordings | Implemented, including full metadata/native common handles; no scanner needed |
| Beamformed RF recording formats | Implemented step 2: [exact native RF/IQ guide](../../../docs/imaging/TELEMED-RF.md); changing headers/geometry, planar I/Q, unsigned clocks and strict incomplete-tail rejection |
| Research C wrapper1.0.1 | [Source/ABI/workflow audit and file-only inspection complete](../../../docs/imaging/TELEMED-NATIVE-AUDIT.md); live host remains unimplemented pending bounded waits, synchronized snapshots, explicit scan control and owned COM/message dispatch |
| Usgfw2 Windows COM | Manufacturer advertises4.4.0; full SDK provided under NDA/password. Public runtime is a separate install. No current COM/device workflow is implemented by files. |
| UsgfwA Android | Manufacturer advertises5.0.2 for MicrUs/MicrUs Pro; separate protected SDK/mobile workflow, no browser/COM equivalence assumed |
| Echo Wave II automation | Separate installed application/.NET client and frame timing contract; not implemented |
| B-to-Lines | Separate postprocessed scanline export tool; not inferred from CH0001 or RF files |

Source findings matter:the published standalone Python RF loader has an RF0003/RF0004 variable-name error, the GUI module starts Tk at import, and a MATLAB RF source-ID conditional has ambiguous precedence for RF0002. Runtime code executes none of these modules or GUIs. The RF reader independently follows the exact writer/recording behavior instead of carrying those errors forward. Protected SDK archives were not downloaded, no installer/DLL/GUI/scanner was launched, and no manufacturer contact was sent.

The selected three-increment recording/inspection baseline is complete. Live wrapper/COM/Android acquisition and other application routes remain explicit follow-ups, with native implementation requirements and access gates recorded in the final audit. Physical/current model/App/firmware/platform/calibration/throughput acceptance remains priority 1, last.

## Verification

Fourteen focused checks cover every signed 16 bit pattern, complete scalar/table metadata, optional/custom geometry, source ownership, lazy reads, position/seek/EOF, empty frames, shape/byte/count bounds, short/shared sources, busy readers, deadline/abort/late setup, forced close, typed common/native tools and 4097 demanded frames with no decoded history. Strict consumers expose concrete setup/source-tool hints and reject invented scanner/clock/sleep methods.

Three publicly supplied channel recordings agree with an independent Python standard-library reference on **97,363,200 sample values and 68,960 metadata words**, including full metadata/payload hashes, all sample sums/extrema and boundary values. The reference hash-checks the manufacturer MATLAB loader but does not execute MATLAB/vendor source. Actual browser module-worker, authenticated worker HTTP and isolated offline core-only install proofs pass. The step 1 selected unminified browser bundle was25,681 bytes with only this file module and the canonical binary helper. No SDK, external runtime, reference recordings or vendor code ships with it.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Imaging · Recording or file · Core · telemedChannelDevice

`health-codec/files/telemed` · [Type declarations](../../../dist/files/telemed.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `telemedChannelDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `readFrame`, `seek`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof telemedChannelDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof telemedChannelDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof telemedChannelDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'imaging'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Imaging · Recording or file · Core · telemedRfDevice</summary>

`health-codec/files/telemed` · [Type declarations](../../../dist/files/telemed.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `telemedRfDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `readFrame`, `seek`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof telemedRfDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof telemedRfDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof telemedRfDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'imaging'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
