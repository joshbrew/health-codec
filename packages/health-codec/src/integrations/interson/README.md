# Interson RF snapshots,owned common source and optional OpenIGTLink receive

<!-- generated overview -->

[Driver directory](../README.md#imaging-and-ultrasound) · [Guide](../../../docs/imaging/INTERSON.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected RF callbacks or exact INT16 OpenIGTLink receive**

Source/common/socket/worker proofs. Host SDK/managed assemblies and physical scanner remain required.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

**Choose a route** · App-supplied data · Network feed. Expand the other options below for their setup and examples.

### App-supplied data · `intersonRfDevice`

#### Setup

Supply `input` when creating the driver. See the [driver guide](../../../docs/imaging/INTERSON.md) for the accepted values. Pass the [connection or input settings](../../../docs/imaging/INTERSON.md) as `setup`.

`input` uses `IntersonRfDeviceOptions { format }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { intersonRfDevice } from 'health-codec/local/interson';

const sensor = intersonRfDevice(input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getImaging();

  if (result.status === 'ok') {
    console.log(result.data.imaging);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `intersonRfDevice` |
| --- | --- |
| Read once | `getImaging()`, `getEvents()`, `getProfile()` |
| Stream names | `imaging`, `events`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `imaging` | `unit`, `samples`, `kind`, `order`, `samplesPerLine` |
| `events` | `kind`, `profile`, `frame`, `native`, `nativeRetainedBytes` |
| `profile` | `unit`, `kind`, `format`, `lines`, `samplesPerLine` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>intersonOpenIgtLinkDevice · Network feed · health-codec-node/interson</summary>

### Network feed · `intersonOpenIgtLinkDevice`

#### Setup

**Node host** · `health-codec-node`.

Supply `options` when creating the driver. See the [driver guide](../../../docs/imaging/INTERSON.md) for the accepted values.

`options` uses `IntersonOpenIgtLinkDeviceOptions { format, port, deviceName, host }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { intersonOpenIgtLinkDevice } from 'health-codec-node/interson';

const sensor = intersonOpenIgtLinkDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getImaging();

  if (result.status === 'ok') {
    console.log(result.data.imaging);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `intersonOpenIgtLinkDevice` |
| --- | --- |
| Read once | `getImaging()`, `getEvents()`, `getProfile()` |
| Stream names | `imaging`, `events`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `imaging` | `unit`, `samples`, `kind`, `order`, `samplesPerLine` |
| `events` | `kind`, `profile`, `frame`, `native`, `nativeRetainedBytes` |
| `profile` | `unit`, `kind`, `format`, `lines`, `samplesPerLine` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

</details>

<!-- end overview -->

<img src="../../../assets/icons/serial.svg" width="28" height="28" alt="Native USB SDK callback protocol">

[Guide](../../../docs/imaging/INTERSON.md) · [manifest](integration.json) · [source/commit pins](source.json) · [provenance](NOTICE.md).

**Selected software scope3/3;direct USB/SDK partial/gated:** source/access audit and passive complete signed16 RF callback snapshots for SeeMore SDK1 and Simpli Array SDK2. `types.ts` owns exact selected I/O and literal dimensions; `rf.ts` owns strict source selection,bounds and source-independent raw/sample storage. `health-codec/local/interson` imports only these original browser-safe tools.

Older SeeMore C++ SDK,SDK1 C++/CLI,Array SDK2 and PLUS/OpenIGTLink routes retain separate version/protocol/dependency contracts. This decoder does not open USB,load .NET/SDK libraries,start scanning or infer calibrated images. [Common/source and optional gateway access](../../../docs/imaging/INTERSON-SOURCE.md) are implemented by `source-types.ts`, `source-value.ts`, `source.ts` and `device.ts`;native DTOs/aliased buffers and exact raw RF/wire clocks remain preserved. One canonical `api/owned-input.ts` lifecycle is shared with file readers and `api/pull.ts` supplies familiar handles. The optional Node TCP source has its own owned folder/public entry. [Final resource/clock/package audit](../../../evidence/audits/interson-final-audit.json) is complete. One low-level reader cannot cancel another;header-v2 duplicate/opaque metadata remains unedited. Native SDK access remains explicit and optional.

<!-- generated driver guide -->

## Interson native RF callback snapshots and separate device routes

**Priority9 / ultrasound / Interson: selected software scope3/3 audited;direct access partial/gated.** The source/access audit and independent RF callback decoder are implemented. [Common/source handles and optional OpenIGTLink receive](../../../docs/imaging/INTERSON-SOURCE.md) are implemented; direct USB/managed-SDK acquisition is separate and unimplemented. [Owned folder](README.md) · [source/commit pins](source.json) · [step1 audit](../../../evidence/audits/interson-step1-audit.json) · [candidate queue](../../../docs/imaging/ULTRASOUND.md).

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

The pinned public Kitware wrappers flatten their managed RF arrays into native signed-short callback storage, sample-fast within each line. The Windows callback bytes are little-endian two's-complement signed16. Source selection is required; payload length never selects a source automatically.

| `format` | Pinned native callback | Storage shape `[lines,samples]` | Exact bytes |
| --- | --- | --- | --- |
| `seemore-sdk1-rf` |`IntersonCxx::Imaging::Scan2DClass::NewRFImageCallbackType` |`[241,2048]` |987,136 |
| `simpli-array-sdk2-rf` |`IntersonArrayCxx::Imaging::Container::NewRFImageCallbackType` |`[127,2048]` |520,192 |

These are the wrapper's full allocated callback dimensions, not a claim that all stored lines/samples represent active physical beams or calibrated depths on every model. SeeMore uses `MAX_VECTORS:241`; Array uses `NBOFLINES:127`; both have `MAX_RFSAMPLES:2048`. Different SDK revisions, cropped/scan-converted output, USB packets, endian-swapped gateway payloads and partial buffers require their own explicit contracts.

The array wrapper copies managed unsigned16 bit patterns into native signed16 `RFImagePixelType`. The full words are preserved, including negative values and upper bytes. The reviewed PLUS Array adapter instead configures its RF import as `VTK_UNSIGNED_CHAR`, despite the wrapper's signed16 callback. **This decoder follows the native callback and does not reproduce that byte-wide RF projection.** It does not claim that an existing PLUS Array RF stream has already preserved those words. Inspect the actual wire scalar/layout before using a gateway.

## Typed output and ownership

| Field | Meaning |
| --- | --- |
| `format` |Explicit selected contract, retained as a literal type |
| `kind:'rf'` |RF callback storage; no synthesized image or I/Q plane |
| `lines`, `samplesPerLine:2048` |Literal source-specific storage dimensions |
| `shape` |`readonly[241,2048]` or `readonly[127,2048]`; selection/narrowing retains those editor hints |
| `order:'line-sample'` |Sample index varies fastest; offset is `line*2048+sample` |
| `unit:'native-digital-counts'` |Unscaled source words; no voltage,pressure or clinical interpretation |
| `samples:Int16Array` |All signed16 values without truncation,filtering or normalization |
| `raw:Uint8Array` |Owned exact visible input bytes, independent of the caller's backing storage |
| `retainedBytes` |Result raw backing plus separate decoded backing on big-endian JS hosts |

On little-endian JS hosts, raw and samples are views of one new allocation. On a big-endian host, a separate Int16Array receives explicit little-endian decoding. The result and shape descriptors are frozen; arrays remain mutable. Editing raw bytes changes their sample view on little-endian hosts. Earlier results stay independent when the producer reuses its input buffer; retaining histories remains caller-controlled. The codec starts no queue, timer, session or implicit cache.

The native callback does not provide acquisition time,frame ID,sample rate,probe identity,geometry/calibration or patient ownership in its arguments. None is fabricated. Keep any separately obtained native metadata alongside the result with its actual provenance. There is no source `timestamp`, guessed frame counter, clock derived from2048 samples, Q plane or `.api.start()` method on a decoded frame.

`maxRetainedBytes` defaults2MiB and accepts0..4MiB. The exact expected length and result-buffer budget are checked before copying/allocating. The codec retains no unrelated bytes behind a source subview. This is a result-buffer bound, not exact engine heap accounting; the host callback copy, caller input, producer storage and caller-retained frames have separate costs. SharedArrayBuffer input is rejected rather than pretending to synchronize with a producer. Run sustained work in the acquisition worker that owns those buffers; no per-sample messaging is required.

Unknown formats,nonbyte/shared input,accessors,hidden/symbol/unknown or explicit-undefined options reject `input` without evaluating option accessors. Wrong source length,partial/trailing/header-bearing buffers reject `format`; insufficient result budget rejects `capacity`. `IntersonRfError` messages contain no sensor bytes,device identity or path. No fallback connection or repair is attempted.

## Three native SDK families, not one interchangeable backend

The reviewed [manufacturer OEM page](https://interson.com/oem-products/) describes Simpli GP-C01/SP-L01 and a Windows32/64 SDK offering. Its [support page](https://interson.com/support/) separates Simpli and ViewBladder application generations and model/serial compatibility. The historical [99-5910 brochure](https://interson.com/wp-content/uploads/2017/09/99-5910.pdf) establishes an older SeeMore/Windows application/SDK context, not a current native ABI.

| Family / PLUS factory name | Exact source boundary |
| --- | --- |
| Older SeeMore / `IntersonVideo` |Separate older vendor C++/USB-driver interface; PLUS documentation mentions `WDAPI1010.dll`. Current callbacks/layout are not inferred from the SDK1/Array wrappers. |
| SeeMore SDK1 / `IntersonSDKCxxVideo` |Public Kitware `IntersonSDKCxx` wrapper around managed `Interson.dll`. Pinned README requires SDK>=1.15 / DLL>=1.0.38.0. SDK1 RF callback is the241×2048 selected contract. |
| Simpli Array SDK2 / `IntersonArraySDKCxxVideo` |Separate public Kitware `IntersonArraySDKCxx`, managed `IntersonArray.dll`, Array tools and runtime dependencies. PLUS header identifies SDK2.X; that is not proof of the exact current vendor release/model compatibility. RF callback is127×2048 signed16. |

The factory names above come from pinned `vtkPlusDeviceFactory.cxx`. The older PLUS web page's prose uses a different SDK1 spelling and says exactly one source, while its own RF example/current source handles B and Rf sources separately. Use the registered type for the selected build and audit its actual compiled device list; do not add compatibility aliases or guess architecture support from that page alone.

Kitware wrappers expose C++ classes and `__stdcall` callbacks and compile C++/CLI with `/clr` against vendor managed assemblies. They are not plain C functions whose ABI can be guessed from a DLL's export names, nor a browser WebUSB protocol. The vendor assemblies/drivers and exact runtime/model/license requirements remain separately supplied. Neither the public wrapper license nor an application download substitutes for those contracts.

Source references: [Kitware SDK1](https://github.com/KitwareMedical/IntersonSDKCxx/tree/208c6463c9128740aedfee36de85d226134ed4ba), [Kitware Array SDK](https://github.com/KitwareMedical/IntersonArraySDKCxx/tree/9440a508b07212b06eae0f6de0b7468bd0418b2b), [PLUS adapters](https://github.com/PlusToolkit/PlusLib/tree/c97543721993d35b8afbe4c5edc5efa7c09d1080/src/PlusDataCollection). All runtime code in this integration is independent; vendor/Kitware/PLUS implementations,headers and binaries are not bundled or executed.

## Native setup, clocks and gateway limits

The reviewed SDK1/Array PLUS connect paths configure source selection,voltage/frequency and callbacks; acquisition start is a separate sequence involving `StartReadScan`/`StartRFReadScan` and `StartBmode`/`StartRFmode`. SDK1 also starts/stops a motor and calls abort/dispose methods; Array has a different container lifecycle. Example sleeps are not completion acknowledgements. A future original host must validate buffer ownership,threading,callback removal/drain,late startup and bounded cleanup against its exact installed SDK. SDK controls are not run by decoder imports or calls.

Both public wrappers reuse callback storage. No exact native acquisition timestamp or sequence argument accompanies the callback. PLUS increments a host frame number and calls `AddItem` without an explicit acquisition timestamp. The Kitware Array OpenIGTLink example generates a host timestamp inside its callback. Preserve these source distinctions; an application-level timestamp or message ID does not prove an acquisition clock or loss-free device sequence.

The Array B-mode wrapper and PLUS unsigned-short import/uint8 cast also differ. This increment does not advertise a B-mode pixel decoder until the selected raw/display contract is resolved. RF-to-brightness conversion and scan conversion are separate transforms, not raw RF access.

The pinned Kitware Array RF server declares an INT16 `IMAGE`, device name `IntersonRF`, header2/metadata and full127×2048 payload. Its example sets probe controls/high voltage and sends on the callback thread. Its hardcoded geometry/sample-rate assumptions and metadata are examples, not measured calibration. It is not automatically launched or installed. Generic [OpenIGTLink](../../../docs/imaging/OPENIGTLINK.md) already preserves raw scalar/endian/geometry/metadata and clocks, but that alone is not an implemented direct Interson driver.

For a gateway route, the host must identify the actual SDK family,server build,selected channel and exact wire scalar/shape. Keep the original image and metadata alongside any common projection, including unexpected/opaque messages. Transport authorization,owner/device targeting and network payload/copy budgets stay with the host. Do not infer a native SDK or calibrated ultrasound modality solely from `deviceName`, substitute the Array uint8 projection for signed16 RF, or issue scan-control messages just to receive data.

## Checks and next increments

Eight focused checks cover both exact callback layouts,all65,536 signed16 patterns,full upper bytes/negative values,row/sample order,unaligned subviews,independent raw storage,shared-input rejection,strict options and capacity limits. Strict consumer hints retain source-specific shapes and reject invented timestamps,native sessions,automatic format detection and Q planes.

An independent Python standard-library fixture generator verifies38 normalized source snapshots from three pinned repositories and callback dimension constants,then emits two complete original byte fixtures. All **753,664 samples** agree with the JavaScript decoder,including full raw hashes and sample sums/extrema. These are synthetic byte-contract checks; no vendor SDK or source implementation is run. Actual browser module-worker and isolated offline core-only install checks pass. The selected unminified browser bundle is2,083 bytes and imports only this profile; no backend or other device is forced in.

**[Step2 is complete](../../../docs/imaging/INTERSON-SOURCE.md):** typed common/source handles and an optional receive-only Node gateway preserve full raw data,native DTOs and custom source tools. **[Step3 is complete](../../../evidence/audits/interson-final-audit.json):** final ownership/resource/clock/package/gateway audit,including independent header-v2 TCP metadata/RF evidence and non-destructive low-level busy rejection. Remaining direct SDK/model gates stay explicit. Direct USB/.NET backend and physical/current firmware acceptance are not completed by this decoder. Physical/live-account acceptance remains priority1,last.
