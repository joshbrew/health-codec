# ISMRMRD raw MRI and physiology streams

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/ISMRMRD.md) · [API reference and types](#api-reference-and-types)

**Read raw MRI acquisition data and experiment settings.** Provide an ISMRMRD file or compatible stream. The HDF5 option uses a separate reader.

**External resources** · [ISMRMRD docs](https://ismrmrd.readthedocs.io/en/stable/overview.html)

<details>
<summary>Supported formats and testing limits</summary>

Established MRI binary/TCP, HDF5 files and experiment XML

Typed raw/finite worker routes and optional Python/HDF5 path checked. Actual scanner/producer and platform acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Imaging](#setup) | File or network feed · Core | Read, subscribe, save messages |
| [Imaging](#option-1) | Recording or file · Node | Read, subscribe, save messages |
| [Imaging](#option-2) | Network feed · Node | Read, subscribe, save messages |
| [Imaging](#option-3) | Recording or file · Core | Read, subscribe, save messages |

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

Only the optional Node HDF5 reader needs Python 3.11+ with h5py==3.15.1. Binary file and TCP routes are separate.

### Imaging · File or network feed · `ismrmrdDevice`

#### Setup

[Find the connection settings and examples](../../../docs/imaging/ISMRMRD.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. `IsmrmrdDeviceOptions`. |
| `setup` | Pass the file or connection settings that your reader expects. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { ismrmrdDevice } from 'health-codec/clinical/ismrmrd';

export async function runSensor({ options, setup }) {
  const sensor = ismrmrdDevice(options);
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

**What you should see** · The console shows the reading under `imaging`. Look for `kind`, `id`, `format`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `kind`, `id`, `format`, `littleEndian` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('imaging', (data) => {
  console.log(data?.kind, data?.id);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `ismrmrdDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Imaging · Recording or file · Node · ismrmrdFileDevice</summary>

### Imaging · Recording or file · `ismrmrdFileDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/imaging/ISMRMRD.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | The value passed to the connection function when the driver starts. Include `path`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { ismrmrdFileDevice } from 'health-codec-node/ismrmrd';

export async function runSensor({ setup }) {
  const sensor = ismrmrdFileDevice();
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

**What you should see** · The console shows the reading under `imaging`. Look for `kind`, `id`, `format`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `kind`, `id`, `format`, `littleEndian` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('imaging', (data) => {
  console.log(data?.kind, data?.id);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `ismrmrdFileDevice`](#api-2)

</details>

<a name="option-2"></a>

<details>
<summary>Imaging · Network feed · Node · ismrmrdTcpDevice</summary>

### Imaging · Network feed · `ismrmrdTcpDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/imaging/ISMRMRD.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | The value passed to the connection function when the driver starts. Include `host`, `port`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { ismrmrdTcpDevice } from 'health-codec-node/ismrmrd';

export async function runSensor({ setup }) {
  const sensor = ismrmrdTcpDevice();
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

**What you should see** · The console shows the reading under `imaging`. Look for `kind`, `id`, `format`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `kind`, `id`, `format`, `littleEndian` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('imaging', (data) => {
  console.log(data?.kind, data?.id);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `ismrmrdTcpDevice`](#api-3)

</details>

<a name="option-3"></a>

<details>
<summary>Imaging · Recording or file · Core · ismrmrdHdf5Device</summary>

### Imaging · Recording or file · `ismrmrdHdf5Device`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

[Find the connection settings and examples](../../../docs/imaging/ISMRMRD.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. `IsmrmrdHdf5DeviceOptions`. |
| `setup` | The input your file opener expects, such as a selected file. Use an empty object if the opener already has the file. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. Include `kind`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup, request })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { ismrmrdHdf5Device } from 'health-codec/files/ismrmrd-hdf5';

export async function runSensor({ options, setup, request }) {
  const sensor = ismrmrdHdf5Device(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', setup);

    // Start task
    const result = await device.getImaging(request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `imaging`. Look for `kind`, `data`, `format`. The connection closes after the read.

**No data?** Check the file format and channel names. A file reader stops at the end. Reopen the file to replay it.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging(request)` | `'imaging'` | `result.data.imaging` | `kind`, `data`, `format`, `path`, `index` |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button. Pass the `imaging` stream options as `streamRequest`.

~~~js
let count = 0;
const live = device.subscribe(
  'imaging',
  (data) => {
    console.log(data?.kind, data?.data);
    return ++count < 10;
  },
  streamRequest,
);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. Save large frames one at a time to limit memory. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('imaging', streamRequest)) {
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
}, streamRequest);

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

[API reference and types for `ismrmrdHdf5Device`](#api-4)

</details>

<!-- end overview -->

[Guide](../../../docs/imaging/ISMRMRD.md) · [integration.json](integration.json) · [types.ts](types.ts) · [codec.ts](codec.ts) · [stream.ts](stream.ts) · [device.ts](device.ts) · [constants.ts](constants.ts)

Public `health-codec/clinical/ismrmrd` owns independent native acquisition/image/waveform/array/config decoding and the typed common mixed imaging handle. Node filesystem/TCP workers live in the matching optional package folder. HDF5 containers are separately implemented;[newer Yardl MRD](../mrd/README.md) is separately implemented,not an alias for these bytes.

[HDF5 container guide](../../../docs/imaging/ISMRMRD-HDF5.md): owned hdf5-types/model/device files link the optional native allocation-budgeted process. [Typed XML](../../../docs/imaging/ISMRMRD-XML.md) is owned by xml.ts/xml-types.ts,generated xml-header-types.ts/xml-schema.ts and the pinned schema/license folder. [Newer Yardl MRD](../mrd/README.md) is separately implemented.

<!-- generated driver guide -->

## ISMRMRD acquisition, image and physiology streams

`health-codec/clinical/ismrmrd` independently decodes the **established fixed-layout ISMRMRD binary protocol**. `health-codec-node/ismrmrd` provides owned file and read-only TCP workers. Both use zero third-party runtime dependencies. This adds raw complex readouts, optional trajectories, image outputs, physiological waveforms, arrays and native text/config/header messages to the [imaging routes](../../../docs/imaging/IMAGING.md).

The established [ISMRMRD format](https://ismrmrd.readthedocs.io/en/stable/overview.html) and the [newer Yardl MRD format](https://ismrmrd.github.io/mrd/reference/format.html) are distinct. This implementation does not label Yardl files or HDF5 containers as fixed-header streams. A `.mrd` suffix alone is not format identification. See [the pinned source inventory](../../../evidence/coverage/ismrmrd-coverage.json) and the remaining-work table below.

## Few-line use

```js
import { createHealthApi } from 'health-codec/api';
import { ismrmrdFileDevice } from 'health-codec-node/ismrmrd';

const scan = createHealthApi({ scan: ismrmrdFileDevice() }).device('scan');
await scan.setup({ path: '/host/authorized/capture.bin', sizeTBytes: 8 });

try {
  for await (const result of scan.stream('imaging')) {
    if (result.status === 'ok') {
      const message = result.data.imaging; // Same native object as result.raw.
      if (message.kind === 'acquisition') await consumeReadout(message);
      else await consumeOtherMessage(message);
    }
  }
} finally {
  await scan.disconnect();
}
```

`getImaging()` reads the next message once; `stream('imaging')` continues from the current cursor. All message kinds are delivered in native order, including XML/config/text and CLOSE. No waveforms, noise/calibration readouts or auxiliary arrays are silently filtered out. Use the discriminant `kind` to route data; `.api.connection()` exposes the typed native iterator, close and stats methods. A CLOSE is delivered once, then the iterator ends. A later getter at EOF returns the common source-error envelope with code `closed`. Do not run two simultaneous readers on one session.

For a source already configured to send this protocol, register `ismrmrdTcpDevice()` and call `setup({host:'127.0.0.1',port:9002})`. The optional add-on selects its TCP worker only for that route. **TCP is plain, unencrypted transport**, accepts an explicit IP literal and does not discover devices or resolve arbitrary names. The host owns network authorization, encryption/tunneling and source identity. No configuration, scanner commands, automatic reconnect, reconstruction jobs or acknowledgments are transmitted. A Gadgetron server that expects a configuration/request workflow will not start a job merely because this reader connects.

The native connection and custom-source escape hatch remain available:

```js
import {
  openIsmrmrd,
  ismrmrdBlobSource,
  ismrmrdValues,
  ismrmrdTrajectory,
} from 'health-codec/clinical/ismrmrd';

const recording = openIsmrmrd(ismrmrdBlobSource(selectedBinaryFile)); // Browser File/Blob.
try {
  for await (const message of recording.messages) {
    if (message.kind === 'acquisition') {
      const complex = ismrmrdValues(message); // Float32Array,real/imag interleaved.
      const trajectory = ismrmrdTrajectory(message); // Explicit Float32Array copy.
      await consume({ header: message.header, complex, trajectory });
    }
  }
} finally {
  await recording.close();
}
```

`IsmrmrdByteSource = {read(maxBytes,signal), close()}` returns 1..maxBytes bytes or `null` at EOF. `openIsmrmrd` owns a valid source once constructed, reads only when `next()` is called, and closes on framing/source failure, return, cancellation or protocol CLOSE. A custom source must honor close/cancellation and impose its own I/O deadline; the core fences late responses but cannot interrupt arbitrary host code. `ismrmrdBlobSource` reads bounded slices; an already-running `Blob.arrayBuffer()` is fenced on return rather than interrupted. For browser CPU isolation, use your own Web Worker; none starts implicitly.

The core common factory accepts `ismrmrdDevice({open, transport:'file'|'tcp'|'native'})`. The `open` callback's concrete input/connection types are retained, including any host-owned extra native methods. Host-specific write/request logic can stay on that connection without changing the read decoder. The built-in workers are deliberately read-only. Breaking a native `for await` loop invokes iterator return and closes the source. Breaking the common stream stops that consumer and preserves its remaining cursor; explicitly disconnect when finished. Cancelling a common operation closes its owned recording.

## Native records and exact layouts

Every decoded message has `{format:'ismrmrd', id, kind, littleEndian, raw}`. `raw` is one owned exact message buffer, including its uint16 ID and padding. Native `headerRaw`, trajectory/data/attribute/text views share that buffer. Caller/source buffers, including Node Buffer subviews, never alias it. Changing returned raw bytes does not rewrite parsed numeric fields or the original file; treat the bytes as caller-owned data.

| ID / kind | Native payload and output |
| --- | --- |
| 1 / `config-file` | Fixed 1024-byte config name/padding in `textBytes`; never opens or resolves the filename |
| 2 / `config-text` | uint32 length followed by opaque `textBytes`; no configuration execution |
| 3 / `header` | uint32 length followed by original experiment XML bytes; no entity expansion, XSD interpretation or external fetch |
| 4 / `close` | ID only; ends this owned session |
| 5 / `text` | uint32 length and original bytes, including empty strings and producer NUL terminators |
| 1008 / `acquisition` | 340-byte `headerRaw`/typed `header`, optional float32 `trajectory`, complex float32 `data` |
| 1022 / `image` | 198-byte `headerRaw`/typed `header`, explicit uint64 `attributeLength`, raw `attributes`, native image `data` |
| 1026 / `waveform` | 40-byte `headerRaw`/typed `header`, raw uint32 `data`; native alignment bytes retained |
| 1030 / `ndarray` | uint16 datatype/version/rank, native-size dimensions, native `data`; output `data_type`, `version`, exact bigint `dimensions`, explicit `sizeTBytes` |

Header parsers are separately available as `parseIsmrmrdAcquisitionHeader`, `parseIsmrmrdImageHeader` and `parseIsmrmrdWaveformHeader`. They accept exactly their native byte lengths. Acquisition/image/waveform version 1 is accepted; unknown versions fail explicitly. NDArray version 0 emitted by the audited Python serializer and version 1 emitted by the C++ major-version implementation use the same audited envelope and are retained as `0 | 1`. Other NDArray versions fail.

`decodeIsmrmrdMessage(bytes, options)` decodes exactly one complete message, copies its bytes and rejects truncated/extra payload. Unknown IDs cannot be skipped safely: this protocol has no universal message-length envelope. The stream fails and closes rather than attempting a guessed resynchronization.

### Acquisition header

All native fields have TypeScript hints with their native spelling:

| Fields | Expected shape |
| --- | --- |
| `version`, `flags` | Literal1; exact uint64 bigint flags |
| `measurement_uid`, `scan_counter`, `acquisition_time_stamp` | Native uint32 values; no authenticated physical identity or UTC assertion |
| `physiology_time_stamp` | Three uint32 clocks; association/units remain producer-specific |
| `number_of_samples`, `available_channels`, `active_channels` | Native uint16 counts; no coil-ID renumbering |
| `channel_mask` | Sixteen exact uint64 bigint words, 1024 possible channel bits |
| `discard_pre`, `discard_post`, `center_sample`, `encoding_space_ref`, `trajectory_dimensions` | Native uint16 metadata; samples are not discarded/cropped or re-centered |
| `sample_time_us` | Stored float32 sample interval in microseconds; invalid/non-finite values remain raw rather than producing a fabricated sample rate |
| `position`, `read_dir`, `phase_dir`, `slice_dir`, `patient_table_position` | Five native float32 triples; native LPS/isocenter geometry, not inferred voxel origins or registered DICOM coordinates |
| `idx` | Nine uint16 counters: `kspace_encode_step_1`, `kspace_encode_step_2`, `average`, `slice`, `contrast`, `phase`, `repetition`, `set`, `segment`; plus eight native `user` counters |
| `user_int`, `user_float` | Eight int32 and eight float32 producer values |

Acquisition data order is real/imaginary component fastest, then sample, then active channel. The native trajectory order is coordinate/dimension fastest, then sample; dimension0 means an empty trajectory. Coil ordering comes from producer/channel metadata, not a guessed dense physical mapping. Flags for noise/calibration/navigation/reversal remain native; no automatic reconstruction, readout reversal, discard removal or coil combination is applied. Compression flags53–56 require a separate known compression profile; the complete-message decoder rejects them as `unsupported` rather than interpreting an unknown compressed body as ordinary floats. The standalone header parser still retains those flags.

### Image header

All 198 native bytes and typed fields are retained: `version`, `data_type`, exact bigint `flags`, `measurement_uid`, `matrix_size[3]`, `field_of_view[3]`, `channels`, five geometry triples, `average`, `slice`, `contrast`, `phase`, `repetition`, `set`, `acquisition_time_stamp`, `physiology_time_stamp[3]`, `image_type`, `image_index`, `image_series_index`, `user_int[8]`, `user_float[8]`, `attribute_string_len`.

Data is x-fastest, then y, z, channels; complex components remain interleaved within each element. `attributeLength` preserves the stream's uint64 length and must agree with the header's uint32 byte length. Both are checked before attribute/pixel allocation. Raw XML MetaAttributes stay available even for unknown/private names. UTF-8 byte length is distinct from JS string length. The reader does not normalize directions, choose a preferred orientation, create a voxel affine, assemble image series or apply intensity/windowing/calibration.

### Waveform header

The waveform header is **not** packed like the acquisition/image headers: `flags` starts at byte 8, not byte 2; total length is 40 bytes including padding. Fields are `version`, exact bigint `flags`, `measurement_uid`, `scan_counter`, `time_stamp`, `number_of_samples`, `channels`, `sample_time_us`, `waveform_id`. Data is uint32 with sample fastest, then channel. Padding before flags and after waveform_id is preserved without requiring it to be zero.

IDs0/1/2/3/4 designate ECG, pulse oximetry, respiration and external waveform categories; custom IDs begin at 1024. Actual calibration, trigger-channel mapping, names and source interpretation belong to experiment XML/producer documentation. A waveform ID alone does not justify a volts, SpO2, PPG or diagnostic projection. No `getEcg` filter is synthesized that might consume or drop unrelated records. All data remains accessible in the mixed native stream.

### Arrays, byte order and text

The protocol writes host-native binary values with no byte-order marker. Python's audited message IDs/lengths are little endian. `byteOrder` defaults to `'little'`; select `'big'` only for a known matching sender/capture. No automatic endian guessing is attempted. NDArray dimensions use C `size_t`: `sizeTBytes` defaults 8, with 4 explicitly supported. Python emits64-bit dimensions; C++ width depends on the host. Never guess this from a filename or host running the reader.

Array dimensions remain exact bigint values; element byte products are checked as bigint before any narrowing/allocation. Empty dimensions/zero-element payloads and scalar rank0 are allowed within bounds. Native dimensions and flat bytes are retained; no cross-producer tensor stride/axis convention is inferred. The audited Python serializer writes its ndarray shape and C-order bytes, which is not grounds to silently transpose arbitrary C++ outputs.

`ismrmrdValues(message)` explicitly copies to a discriminated typed result:

| Native datatype | Result |
| --- | --- |
| 1 USHORT /2 SHORT | `uint16` Uint16Array / `int16` Int16Array |
| 3 UINT /4 INT | `uint32` Uint32Array / `int32` Int32Array |
| 5 FLOAT /6 DOUBLE | `float32` Float32Array / `float64` Float64Array |
| 7 CXFLOAT /8 CXDOUBLE | `complex64` Float32Array / `complex128` Float64Array; components2 |

Acquisitions always select complex64, waveforms uint32. Components are swapped only when host/sender endianness differs; NaN payload bits and signed zero are preserved. No magnitude, phase, calibration, coil reduction or reconstruction is implied. `ismrmrdTrajectory(acquisition)` explicitly copies float32 coordinates. Raw data is always available without either allocation.

`ismrmrdFlag(flags,position)` checks exact 1-based positions1..64. Autocomplete constants `ismrmrdAcquisitionFlags`, `ismrmrdImageFlags`, `ismrmrdDataTypes`, `ismrmrdImageTypes` mirror the pinned native enums. Flag constants are positions, not bitmask numbers. For example `ismrmrdFlag(message.header.flags, ismrmrdAcquisitionFlags.IS_NOISE_MEASUREMENT)` avoids JS32-bit truncation.

`ismrmrdText(textMessage)` strictly decodes UTF-8 only when requested, preserving BOM/NUL characters. `{stripFinalNuls:true}` explicitly strips terminal NUL bytes/padding. Invalid UTF-8 fails `text`; original bytes remain available. Image attributes remain raw bytes. The separately imported [typed XML module](../../../docs/imaging/ISMRMRD-XML.md) explicitly parses header `textBytes` and image `attributes`; neither it nor vendor configuration is automatically loaded by this binary reader.

## Efficiency, limits and lifecycle

| Limit | Default / maximum |
| --- | --- |
| Whole message `maxMessageBytes` | 64 MiB /256 MiB |
| Text/image metadata `maxMetadataBytes` | 1 MiB /16 MiB |
| Source chunk `maxChunkBytes` | 64 KiB /16 MiB |
| NDArray rank `maxDimensions` | 16 /64 |
| Node file `maxFileBytes` | 32 GiB /1TiB |
| Node initialization/per-complete-message `timeoutMs` | 30s /120s |
| Node TCP connection `connectTimeoutMs` | 10s /120s |
| Node TCP paused buffer `maxBufferedBytes` | 1 MiB /16 MiB; minimum 64 KiB |
| Pending reads / automatic prefetch | One /none |

The core reads a bounded native prefix, checks exact payload products/metadata lengths, then allocates one complete message. It retains at most one bounded transport chunk plus the message under construction and small prefix buffers. Packet bytes are copied for source isolation. Header objects are parsed once per final decode; framing uses lightweight size fields. Typed conversion allocates separately only when requested. Native output buffers transfer from the Node worker without an extra parent copy; payload views continue sharing that transferred buffer.

Each Node connection owns one worker. File reads are sequential, bounded and demand-driven; no whole-file buffering or indexing scan occurs. TCP uses the existing bounded paused-mode byte port, loaded only by that selected worker. A per-next complete-message timer defeats indefinitely dribbling sources and excludes consumer pauses. File size is checked at open; the host must keep source files unchanged and enforce path/symlink/authorization policy. No HDF5, Python, FFI, WebSocket, GPU or reconstruction dependency is downloaded/imported by these routes.

A protocol CLOSE ends the owned connection without probing for more data. Already-buffered trailing bytes are rejected; the reader does not read beyond CLOSE to look for future bytes. By default EOF without CLOSE is `truncated`. Explicit `{allowEof:true}` permits clean EOF at a message boundary, including an empty file; partial IDs/headers/payloads still fail. Native source return/close disposes the source. Node close/abort/timeout terminates the worker, releases its file/socket and rejects pending work; close is idempotent. Pending core host I/O still needs a cooperative source as described above.

Direct APIs throw fixed `IsmrmrdError` codes: `input`, `version`, `message`, `datatype`, `bounds`, `truncated`, `unsupported`, `text`, `busy`, `closed`, `aborted`, `io`, `timeout`. Node workers sanitize OS/native errors and do not return file paths or socket diagnostics. Common handles use the usual health-codec source/status envelopes. No retry/replay, reconnect, storage, durable delivery or clock synchronization occurs automatically.

## Validation and remaining routes

Independent stdlib-only Python `struct` packets cover both byte orders, all 8 datatypes, 32/64-bit NDArray dimensions, Python 0/C++1 array versions, trajectories, configuration/XML/text, alignment padding and exact uint64 fields. Python `ctypes` separately confirms waveform size/offsets. Focused tests cover every split boundary of representative records, malformed/truncated/oversized packets, raw/typed ownership, strict consumer hints, actual file and TCP workers, cancellation/cleanup, bounded pauses, whole-message deadlines and absence of command writes. [Machine evidence](../../../evidence/coverage/ismrmrd-coverage.json) records final counts, source pins and physical/platform omissions. The optional add-on ships `examples/ismrmrd-read.mjs` for a finite host-authorized capture.

| Route | Status / next work |
| --- | --- |
| Established ISMRMRD fixed binary messages | Implemented at the documented codec/file/TCP worker boundary; actual scanner/exporter acceptance pending |
| Established HDF5 `.mrd` containers | [Separate implemented typed container route](../../../docs/imaging/ISMRMRD-HDF5.md), with bounded native VLEN callbacks and explicit Python/HDF5 process; real producer/platform acceptance remains |
| Experiment XML / image MetaAttributes | [Implemented separate typed profile](../../../docs/imaging/ISMRMRD-XML.md): all 36 pinned experiment types, native ordered image attributes, explicit encoding selection and raw XML preservation; not arbitrary XSD validation or inferred scan identity |
| Newer MRD Yardl binary / NDJSON | [Implemented separately for the pinned2.2.1 schemas](../../../docs/imaging/MRD.md), including nanosecond clocks, all 22 intermediates/Pulseq stream variants and optional workers; no earlier header/clock assumptions are applied |
| Gadgetron reconstruction | External selected backend only; no job submission, installation, launch or reconstructed results promised by merely opening TCP |
| Vendor raw files, RF/IQ and scanner control | Exact model/software/approved SDK contracts required; separate from this protocol |
| Clinical/physical acceptance | No real scanner, patient dataset or hospital network used; source identity, timing, geometry, calibration, retention and permissions remain explicit host responsibilities |

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Imaging · File or network feed · Core · ismrmrdDevice

`health-codec/clinical/ismrmrd` · [Type declarations](../../../dist/clinical/ismrmrd.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `ismrmrdDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof ismrmrdDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof ismrmrdDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof ismrmrdDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Imaging · Recording or file · Node · ismrmrdFileDevice</summary>

`health-codec-node/ismrmrd` · [Type declarations](../../../../health-codec-node/src/ismrmrd.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `ismrmrdFileDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `IsmrmrdFileOptions`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof ismrmrdFileDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof ismrmrdFileDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-3"></a>

<details>
<summary>Imaging · Network feed · Node · ismrmrdTcpDevice</summary>

`health-codec-node/ismrmrd` · [Type declarations](../../../../health-codec-node/src/ismrmrd.d.ts) · [Setup example](#option-2)

| Call | What you get |
| --- | --- |
| `ismrmrdTcpDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `IsmrmrdTcpOptions`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof ismrmrdTcpDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof ismrmrdTcpDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

<a name="api-4"></a>

<details>
<summary>Imaging · Recording or file · Core · ismrmrdHdf5Device</summary>

`health-codec/files/ismrmrd-hdf5` · [Type declarations](../../../dist/files/ismrmrd-hdf5.d.ts) · [Setup example](#option-3)

| Call | What you get |
| --- | --- |
| `ismrmrdHdf5Device(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging(request)` | `result.data.imaging` |
| `device.subscribe('imaging', callback, streamRequest)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging', streamRequest)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof ismrmrdHdf5Device>;
type Settings = Parameters<Definition['setup']>[0];
type Driver = ReturnType<typeof ismrmrdHdf5Device>;

type SensorInputs = {
  options: Parameters<typeof ismrmrdHdf5Device>[0];
  setup: Settings;
  request: Parameters<Driver['getImaging']>[0];
};
~~~

The typed function starts with `export async function runSensor({ options, setup, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof ismrmrdHdf5Device>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getImaging']>;
type Reply = Awaited<ReturnType<Device['getImaging']>>;
type ImagingData = typeof result.data.imaging;
type Original = typeof result.raw;
type Native = Device['api'];
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
