# Interson RF snapshots, owned common source and optional OpenIGTLink receive

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/INTERSON.md) · [API reference and types](#api-reference-and-types)

**Collect ultrasound signal samples.** Supply data from the Interson SDK or select the supported 16-bit OpenIGTLink feed.

**External resources** · [Interson OEM products](https://interson.com/oem-products/)

<details>
<summary>Supported formats and testing limits</summary>

Selected RF callbacks or exact INT16 OpenIGTLink receive

Source/common/socket/worker proofs. Host SDK/managed assemblies and physical scanner remain required.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Imaging](#setup) | App-supplied data · Core | Read, subscribe, save messages |
| [Imaging](#option-1) | Network feed · Node | Read, subscribe, save messages |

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

### Imaging · App-supplied data · `intersonRfDevice`

#### Setup

[Find the connection settings and examples](../../../docs/imaging/INTERSON.md).

| Pass in | Where it comes from |
| --- | --- |
| `input` | The data or connection your app gives the driver. Include `format`. |
| `setup` | The input needed by your data source. Pass an empty object if the app has already configured the source. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ input, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { intersonRfDevice } from 'health-codec/local/interson';

export async function runSensor({ input, setup }) {
  const sensor = intersonRfDevice(input);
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

**What you should see** · The console shows the reading under `imaging`. Look for `unit`, `samples`, `kind`. The connection closes after the read.

To try events, change `device.getImaging()` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `unit`, `samples`, `kind`, `order`, `samplesPerLine` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `kind`, `profile`, `frame`, `native`, `nativeRetainedBytes` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `unit`, `kind`, `format`, `lines`, `samplesPerLine` |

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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `intersonRfDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Imaging · Network feed · Node · intersonOpenIgtLinkDevice</summary>

### Imaging · Network feed · `intersonOpenIgtLinkDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/imaging/INTERSON.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `format`, `port`, `deviceName`, `host`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { intersonOpenIgtLinkDevice } from 'health-codec-node/interson';

export async function runSensor({ options }) {
  const sensor = intersonOpenIgtLinkDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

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

**What you should see** · The console shows the reading under `imaging`. Look for `unit`, `samples`, `kind`. The connection closes after the read.

To try events, change `device.getImaging()` to `device.getEvents()` in the task. Look under `result.data.events`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `unit`, `samples`, `kind`, `order`, `samplesPerLine` |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `kind`, `profile`, `frame`, `native`, `nativeRetainedBytes` |
| Profile or device status | `device.getProfile()` | `'profile'` | `result.data.profile` | `unit`, `kind`, `format`, `lines`, `samplesPerLine` |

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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `intersonOpenIgtLinkDevice`](#api-2)

</details>

<!-- end overview -->

<img src="../../../assets/icons/serial.svg" width="28" height="28" alt="Native USB SDK callback protocol">

[Guide](../../../docs/imaging/INTERSON.md) · [manifest](integration.json) · [source/commit pins](source.json) · [provenance](NOTICE.md).

**Selected software scope3/3;direct USB/SDK partial/gated:** source/access audit and passive complete signed16 RF callback snapshots for SeeMore SDK1 and Simpli Array SDK2. `types.ts` owns exact selected I/O and literal dimensions; `rf.ts` owns strict source selection,bounds and source-independent raw/sample storage. `health-codec/local/interson` imports only these original browser-safe tools.

Older SeeMore C++ SDK,SDK1 C++/CLI,Array SDK2 and PLUS/OpenIGTLink routes retain separate version/protocol/dependency contracts. This decoder does not open USB,load .NET/SDK libraries,start scanning or infer calibrated images. [Common/source and optional gateway access](../../../docs/imaging/INTERSON-SOURCE.md) are implemented by `source-types.ts`, `source-value.ts`, `source.ts` and `device.ts`;native DTOs/aliased buffers and exact raw RF/wire clocks remain preserved. One canonical `api/owned-input.ts` lifecycle is shared with file readers and `api/pull.ts` supplies familiar handles. The optional Node TCP source has its own owned folder/public entry. [Final resource/clock/package audit](../../../evidence/audits/interson-final-audit.json) is complete. One low-level reader cannot cancel another;header-v2 duplicate/opaque metadata remains unedited. Native SDK access remains explicit and optional.

<!-- generated driver guide -->

## Interson native RF callback snapshots and separate device routes

**Priority 9 / ultrasound / Interson: selected software scope3/3 audited; direct access partial/gated.** The source/access audit and independent RF callback decoder are implemented. [Common/source handles and optional OpenIGTLink receive](../../../docs/imaging/INTERSON-SOURCE.md) are implemented; direct USB/managed-SDK acquisition is separate and unimplemented. [Owned folder](README.md) · [source/commit pins](source.json) · [step 1 audit](../../../evidence/audits/interson-step1-audit.json) · [candidate queue](../../../docs/imaging/ULTRASOUND.md).

```js
import { decodeIntersonRf } from 'health-codec/local/interson';

// Bytes copied by your authorized native host from one complete RF callback.
const frame = decodeIntersonRf(callbackBytes, {
  format: 'simpli-array-sdk2-rf',
});
console.log(frame.shape, frame.samples, frame.raw);
```

This is a passive decoder, not USB framing, a file format detector or a native binding. Input must be an explicit Uint8Array snapshot of exactly one selected callback. A native callback pointer must first be copied by its host while valid, before the producer reuses it. No SDK, DLL, .NET, PLUS, OpenIGTLink, worker, renderer or backend is imported by this entry.

## Exact selected RF contracts

The pinned public Kitware wrappers flatten their managed RF arrays into native signed-short callback storage, sample-fast within each line. The Windows callback bytes are little-endian two's-complement signed 16. Source selection is required; payload length never selects a source automatically.

| `format` | Pinned native callback | Storage shape `[lines,samples]` | Exact bytes |
| --- | --- | --- | --- |
| `seemore-sdk1-rf` | `IntersonCxx::Imaging::Scan2DClass::NewRFImageCallbackType` | `[241,2048]` | 987,136 |
| `simpli-array-sdk2-rf` | `IntersonArrayCxx::Imaging::Container::NewRFImageCallbackType` | `[127,2048]` | 520,192 |

These are the wrapper's full allocated callback dimensions, not a claim that all stored lines/samples represent active physical beams or calibrated depths on every model. SeeMore uses `MAX_VECTORS:241`; Array uses `NBOFLINES:127`; both have `MAX_RFSAMPLES:2048`. Different SDK revisions, cropped/scan-converted output, USB packets, endian-swapped gateway payloads and partial buffers require their own explicit contracts.

The array wrapper copies managed unsigned 16 bit patterns into native signed 16 `RFImagePixelType`. The full words are preserved, including negative values and upper bytes. The reviewed PLUS Array adapter instead configures its RF import as `VTK_UNSIGNED_CHAR`, despite the wrapper's signed 16 callback. **This decoder follows the native callback and does not reproduce that byte-wide RF projection.** It does not claim that an existing PLUS Array RF stream has already preserved those words. Inspect the actual wire scalar/layout before using a gateway.

## Typed output and ownership

| Field | Meaning |
| --- | --- |
| `format` | Explicit selected contract, retained as a literal type |
| `kind:'rf'` | RF callback storage; no synthesized image or I/Q plane |
| `lines`, `samplesPerLine:2048` | Literal source-specific storage dimensions |
| `shape` | `readonly[241,2048]` or `readonly[127,2048]`; selection/narrowing retains those editor hints |
| `order:'line-sample'` | Sample index varies fastest; offset is `line*2048+sample` |
| `unit:'native-digital-counts'` | Unscaled source words; no voltage, pressure or clinical interpretation |
| `samples:Int16Array` | All signed 16 values without truncation, filtering or normalization |
| `raw:Uint8Array` | Owned exact visible input bytes, independent of the caller's backing storage |
| `retainedBytes` | Result raw backing plus separate decoded backing on big-endian JS hosts |

On little-endian JS hosts, raw and samples are views of one new allocation. On a big-endian host, a separate Int16Array receives explicit little-endian decoding. The result and shape descriptors are frozen; arrays remain mutable. Editing raw bytes changes their sample view on little-endian hosts. Earlier results stay independent when the producer reuses its input buffer; retaining histories remains caller-controlled. The codec starts no queue, timer, session or implicit cache.

The native callback does not provide acquisition time, frame ID, sample rate, probe identity, geometry/calibration or patient ownership in its arguments. None is fabricated. Keep any separately obtained native metadata alongside the result with its actual provenance. There is no source `timestamp`, guessed frame counter, clock derived from 2048 samples, Q plane or `.api.start()` method on a decoded frame.

`maxRetainedBytes` defaults 2 MiB and accepts0..4 MiB. The exact expected length and result-buffer budget are checked before copying/allocating. The codec retains no unrelated bytes behind a source subview. This is a result-buffer bound, not exact engine heap accounting; the host callback copy, caller input, producer storage and caller-retained frames have separate costs. SharedArrayBuffer input is rejected rather than pretending to synchronize with a producer. Run sustained work in the acquisition worker that owns those buffers; no per-sample messaging is required.

Unknown formats, nonbyte/shared input, accessors, hidden/symbol/unknown or explicit-undefined options reject `input` without evaluating option accessors. Wrong source length, partial/trailing/header-bearing buffers reject `format`; insufficient result budget rejects `capacity`. `IntersonRfError` messages contain no sensor bytes, device identity or path. No fallback connection or repair is attempted.

## Three native SDK families, not one interchangeable backend

The reviewed [manufacturer OEM page](https://interson.com/oem-products/) describes Simpli GP-C01/SP-L01 and a Windows 32/64 SDK offering. Its [support page](https://interson.com/support/) separates Simpli and ViewBladder application generations and model/serial compatibility. The historical [99-5910 brochure](https://interson.com/wp-content/uploads/2017/09/99-5910.pdf) establishes an older SeeMore/Windows application/SDK context, not a current native ABI.

| Family / PLUS factory name | Exact source boundary |
| --- | --- |
| Older SeeMore / `IntersonVideo` | Separate older vendor C++/USB-driver interface; PLUS documentation mentions `WDAPI1010.dll`. Current callbacks/layout are not inferred from the SDK1/Array wrappers. |
| SeeMore SDK1 / `IntersonSDKCxxVideo` | Public Kitware `IntersonSDKCxx` wrapper around managed `Interson.dll`. Pinned README requires SDK>=1.15 / DLL>=1.0.38.0. SDK1 RF callback is the 241×2048 selected contract. |
| Simpli Array SDK2 / `IntersonArraySDKCxxVideo` | Separate public Kitware `IntersonArraySDKCxx`, managed `IntersonArray.dll`, Array tools and runtime dependencies. PLUS header identifies SDK2.X; that is not proof of the exact current vendor release/model compatibility. RF callback is 127×2048 signed 16. |

The factory names above come from pinned `vtkPlusDeviceFactory.cxx`. The older PLUS web page's prose uses a different SDK1 spelling and says exactly one source, while its own RF example/current source handles B and Rf sources separately. Use the registered type for the selected build and audit its actual compiled device list; do not add compatibility aliases or guess architecture support from that page alone.

Kitware wrappers expose C++ classes and `__stdcall` callbacks and compile C++/CLI with `/clr` against vendor managed assemblies. They are not plain C functions whose ABI can be guessed from a DLL's export names, nor a browser WebUSB protocol. The vendor assemblies/drivers and exact runtime/model/license requirements remain separately supplied. Neither the public wrapper license nor an application download substitutes for those contracts.

Source references: [Kitware SDK1](https://github.com/KitwareMedical/IntersonSDKCxx/tree/208c6463c9128740aedfee36de85d226134ed4ba), [Kitware Array SDK](https://github.com/KitwareMedical/IntersonArraySDKCxx/tree/9440a508b07212b06eae0f6de0b7468bd0418b2b), [PLUS adapters](https://github.com/PlusToolkit/PlusLib/tree/c97543721993d35b8afbe4c5edc5efa7c09d1080/src/PlusDataCollection). All runtime code in this integration is independent; vendor/Kitware/PLUS implementations, headers and binaries are not bundled or executed.

## Native setup, clocks and gateway limits

The reviewed SDK1/Array PLUS connect paths configure source selection, voltage/frequency and callbacks; acquisition start is a separate sequence involving `StartReadScan`/`StartRFReadScan` and `StartBmode`/`StartRFmode`. SDK1 also starts/stops a motor and calls abort/dispose methods; Array has a different container lifecycle. Example sleeps are not completion acknowledgements. A future original host must validate buffer ownership, threading, callback removal/drain, late startup and bounded cleanup against its exact installed SDK. SDK controls are not run by decoder imports or calls.

Both public wrappers reuse callback storage. No exact native acquisition timestamp or sequence argument accompanies the callback. PLUS increments a host frame number and calls `AddItem` without an explicit acquisition timestamp. The Kitware Array OpenIGTLink example generates a host timestamp inside its callback. Preserve these source distinctions; an application-level timestamp or message ID does not prove an acquisition clock or loss-free device sequence.

The Array B-mode wrapper and PLUS unsigned-short import/uint8 cast also differ. This increment does not advertise a B-mode pixel decoder until the selected raw/display contract is resolved. RF-to-brightness conversion and scan conversion are separate transforms, not raw RF access.

The pinned Kitware Array RF server declares an INT16 `IMAGE`, device name `IntersonRF`, header2/metadata and full127×2048 payload. Its example sets probe controls/high voltage and sends on the callback thread. Its hardcoded geometry/sample-rate assumptions and metadata are examples, not measured calibration. It is not automatically launched or installed. Generic [OpenIGTLink](../../../docs/imaging/OPENIGTLINK.md) already preserves raw scalar/endian/geometry/metadata and clocks, but that alone is not an implemented direct Interson driver.

For a gateway route, the host must identify the actual SDK family, server build, selected channel and exact wire scalar/shape. Keep the original image and metadata alongside any common projection, including unexpected/opaque messages. Transport authorization, owner/device targeting and network payload/copy budgets stay with the host. Do not infer a native SDK or calibrated ultrasound modality solely from `deviceName`, substitute the Array uint8 projection for signed 16 RF, or issue scan-control messages just to receive data.

## Checks and next increments

Eight focused checks cover both exact callback layouts, all 65,536 signed 16 patterns, full upper bytes/negative values, row/sample order, unaligned subviews, independent raw storage, shared-input rejection, strict options and capacity limits. Strict consumer hints retain source-specific shapes and reject invented timestamps, native sessions, automatic format detection and Q planes.

An independent Python standard-library fixture generator verifies38 normalized source snapshots from three pinned repositories and callback dimension constants, then emits two complete original byte fixtures. All **753,664 samples** agree with the JavaScript decoder, including full raw hashes and sample sums/extrema. These are synthetic byte-contract checks; no vendor SDK or source implementation is run. Actual browser module-worker and isolated offline core-only install checks pass. The selected unminified browser bundle is 2,083 bytes and imports only this profile; no backend or other device is forced in.

**[Step 2 is complete](../../../docs/imaging/INTERSON-SOURCE.md):** typed common/source handles and an optional receive-only Node gateway preserve full raw data, native DTOs and custom source tools. **[Step 3 is complete](../../../evidence/audits/interson-final-audit.json):** final ownership/resource/clock/package/gateway audit, including independent header-v2 TCP metadata/RF evidence and non-destructive low-level busy rejection. Remaining direct SDK/model gates stay explicit. Direct USB/.NET backend and physical/current firmware acceptance are not completed by this decoder. Physical/live-account acceptance remains priority 1, last.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Imaging · App-supplied data · Core · intersonRfDevice

`health-codec/local/interson` · [Type declarations](../../../dist/local/interson.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `intersonRfDevice(input)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof intersonRfDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  input: Parameters<typeof intersonRfDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ input, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof intersonRfDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'imaging'
  | 'events'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Imaging · Network feed · Node · intersonOpenIgtLinkDevice</summary>

`health-codec-node/interson` · [Type declarations](../../../../health-codec-node/src/interson.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `intersonOpenIgtLinkDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `await device.getEvents()` | `result.data.events` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `stats`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof intersonOpenIgtLinkDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof intersonOpenIgtLinkDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'imaging'
  | 'events'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
