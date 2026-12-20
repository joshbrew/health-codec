# Clarius Research playback and Cast13.1 receive/native SDK host

<!-- generated overview -->

[Driver directory](../README.md#imaging-and-ultrasound) · [Guide](../../../docs/imaging/CLARIUS-NATIVE.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Research recordings, supplied Cast callbacks, optional Cast13.1 native receive**

Compiled peer and actual Windows SDK init/destroy checked. Physical probe, endpoint and current firmware acceptance pending.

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

**Choose a route** · Recording or file · App-supplied data · Host session. Expand the other options below for their setup and examples.

### Recording or file · `clariusRawDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `input` when creating the driver. See the [driver guide](../../../docs/imaging/CLARIUS-NATIVE.md) for the accepted values. Pass the [connection or input settings](../../../docs/imaging/CLARIUS-NATIVE.md) as `setup`.

`input` uses `ClariusRawDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusRawDevice } from 'health-codec/files/clarius';

const sensor = clariusRawDevice(input);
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

| While connected | `clariusRawDevice` |
| --- | --- |
| Read once | `getImaging()`, `getProfile()` |
| Stream names | `imaging`, `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `readFrame`, `seek`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `imaging` | `samples`, `header`, `kind`, `index`, `fileOffset` |
| `profile` | `id`, `numFrames`, `numScanLines`, `numSamplesPerLine`, `sampleSizeInBytes` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('imaging', (data) => {
  console.log(data?.samples, data?.header);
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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>clariusSidecarDevice · Recording or file · health-codec/files/clarius</summary>

### Recording or file · `clariusSidecarDevice`

#### Setup

**File input** · Supply the recording or a reader for the selected format. A file stream ends at the end of the recording.

Supply `kind`, `input` when creating the driver. See the [driver guide](../../../docs/imaging/CLARIUS-NATIVE.md) for the accepted values. Pass the [connection or input settings](../../../docs/imaging/CLARIUS-NATIVE.md) as `setup`. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`input` uses `ClariusSidecarDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusSidecarDevice } from 'health-codec/files/clarius';

const sensor = clariusSidecarDevice(kind, input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  if (!device.capabilities().read.includes(metric)) {
    throw new Error('Choose a metric registered for this device');
  }

  const result = await device.read(metric, request);

  if (result.status === 'ok') {
    console.log(result.data);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `clariusSidecarDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `stats`, `close` |

Choose a sidecar type. Inertial vectors and metadata records have different fields. Match the recording clock before aligning them with images. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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
4. Let the reader reach the end or stop it early. Release any file handles your app kept open.

</details>

<details>
<summary>clariusCastDevice · App-supplied data · health-codec/local/clarius</summary>

### App-supplied data · `clariusCastDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/imaging/CLARIUS-NATIVE.md) for the accepted values. Pass the [connection or input settings](../../../docs/imaging/CLARIUS-NATIVE.md) as `setup`.

`options` uses `ClariusCastDeviceOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusCastDevice } from 'health-codec/local/clarius';

const sensor = clariusCastDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `clariusCastDevice` |
| --- | --- |
| Read once | `getEvents()`, `getImaging()`, `getAccelerometer()`, `getGyroscope()`, `getMagnetometer()` |
| Stream names | `events`, `imaging`, `accelerometer`, `gyroscope`, `magnetometer` |
| `device.api` | `connection`, `bufferStats` |
| `device.api.connection()` | `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `kind` |
| `imaging` | `kind`, `data`, `info` |
| `accelerometer`, `gyroscope`, `magnetometer` | `unit`, `x`, `y`, `z`, `timestampNs` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.kind);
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
  for await (const reading of device.stream('events')) {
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

Inspect the reader with `device.api.bufferStats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<details>
<summary>clariusCastSourceDevice · App-supplied data · health-codec/local/clarius</summary>

### App-supplied data · `clariusCastSourceDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/imaging/CLARIUS-NATIVE.md) for the accepted values. Pass the [connection or input settings](../../../docs/imaging/CLARIUS-NATIVE.md) as `setup`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusCastSourceDevice } from 'health-codec/local/clarius';

const sensor = clariusCastSourceDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `clariusCastSourceDevice` |
| --- | --- |
| Read once | `getEvents()`, `getImaging()`, `getAccelerometer()`, `getGyroscope()`, `getMagnetometer()` |
| Stream names | `events`, `imaging`, `accelerometer`, `gyroscope`, `magnetometer` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `kind` |
| `imaging` | `kind`, `data`, `info` |
| `accelerometer`, `gyroscope`, `magnetometer` | `unit`, `x`, `y`, `z`, `timestampNs` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.kind);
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
  for await (const reading of device.stream('events')) {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<details>
<summary>clariusCastNativeDevice · Host session · health-codec-node/clarius</summary>

### Host session · `clariusCastNativeDevice`

#### Setup

**Node host** · `health-codec-node` requires Python 3.11+, the Cast library and the authorized scanner endpoint.

Supply `input` when creating the driver. See the [driver guide](../../../docs/imaging/CLARIUS-NATIVE.md) for the accepted values.

`input` uses `{ source, libraryPath, port, pythonExecutable, librarySha256, address, certificate, storeDir }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { clariusCastNativeDevice } from 'health-codec-node/clarius';

const sensor = clariusCastNativeDevice(input);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getEvents();

  if (result.status === 'ok') {
    console.log(result.data.events);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `clariusCastNativeDevice` |
| --- | --- |
| Read once | `getEvents()`, `getImaging()`, `getAccelerometer()`, `getGyroscope()`, `getMagnetometer()` |
| Stream names | `events`, `imaging`, `accelerometer`, `gyroscope`, `magnetometer` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `probeInfo`, `status`, `stats`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `kind` |
| `imaging` | `kind`, `data`, `info` |
| `accelerometer`, `gyroscope`, `magnetometer` | `unit`, `x`, `y`, `z`, `timestampNs` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.kind);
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
  for await (const reading of device.stream('events')) {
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
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

</details>

<!-- end overview -->

<img src="../../../assets/icons/serial.svg" width="28" height="28" alt="Native device protocol family">

Owned [route manifest](integration.json) · [setup/data guide](../../../docs/imaging/CLARIUS.md) · [source pins](source.json) · [provenance](NOTICE.md).

**Selected baseline 3/3 complete:** native already-decompressed Research `.raw` recordings, metadata/geometry, complete recorded IMU and per-frame TGC, plus Cast13.1 callback/source and optional native SDK acquisition. `codec.ts`/`reader.ts`/`device.ts` own raw playback; `yaml.ts`/`sidecar.ts`/`sidecar-reader.ts`/`sidecar-device.ts` own the bounded native sidecar path. Both retain concrete source tools and share the owned input/pull lifecycle. Source IDs and clocks are preserved without firmware or epoch inference.

See the [sidecar setup, complete data contracts and limits](../../../docs/imaging/CLARIUS-SIDECARS.md), [published sidecar source pins](sidecar-source.json) and [step 2 audit](../../../evidence/audits/clarius-step2-audit.json). Native unknown fields/source text remain available; conflicting magnetometer units require explicit host labels and never trigger conversion. Readers await callbacks with no record history.

Public Cast, Research, Solum and IMU sources are pinned separately. The [Cast receive guide](../../../docs/imaging/CLARIUS-CAST.md) covers supplied-host callbacks. `cast-types.ts` owns pinned 13.1 structures, `cast.ts` owns synchronous snapshots/bounds, `cast-device.ts` composes the canonical callback bridge and `cast-source.ts` composes demand-driven sources using the same projections. The [native guide/final audit](../../../docs/imaging/CLARIUS-NATIVE.md) points to the optional `health-codec-node/src/integrations/clarius` C declarations, callback queue, child bridge and client. Cast prose describes v12 while headers declare13.1; full source/compiled ABI checks and real WindowsSDK init/destroy without endpoint pass. Solum is a separate access-gated OEM/probe-certificate workflow. Import/construction opens no runtime; physical acceptance remains priority1,last.

<!-- generated driver guide -->

## Clarius Cast native host and selected baseline audit

**Priority 9 / ultrasound / Clarius: selected receive/playback baseline 3/3 complete.** The optional `health-codec-node/clarius` entry owns a hash-pinned Cast 13.1 C runtime in an isolated Python process. It uses Python 3.11+ standard-library ctypes, not the reduced vendor Python wrapper, NumPy, Koffi or a bundled SDK. Importing/constructing the device opens nothing. Select this entry only when you need a native SDK; [file playback](../../../docs/imaging/CLARIUS.md), [sidecars](../../../docs/imaging/CLARIUS-SIDECARS.md) and [supplied-host callbacks](../../../docs/imaging/CLARIUS-CAST.md) work independently. [Final evidence](../../../evidence/audits/clarius-final-audit.json) · [owned folder](README.md).

```js
import { createHealthApi } from 'health-codec/api';
import { clariusCastNativeDevice } from 'health-codec-node/clarius';

// nativeOptions are host configuration, not values accepted from remote requests.
const api = createHealthApi({
  probe: clariusCastNativeDevice(nativeOptions),
});
const probe = await api.device('probe').start({});
for await (const r of probe.stream('events')) {
  if (r.status === 'ok') await saveNativeEvent(r.data.events);
}
await probe.disconnect();
```

Select `getImaging`, `getAccelerometer`, `getGyroscope`, `getMagnetometer` or `getEvents` with the same handles as the supplied-host route. `raw` retains the full callback event and the original byte order, struct field names, timestamps, TGC and correlated positions. Each getter consumes the next selected event; multiple axis getters consume different standalone IMU samples. Use events for correlated axes and imaging for frame-tagged IMU. No sleep/heart-rate/temperature getter is fabricated. The same host-pinned factory works in the existing authenticated acquisition-worker HTTP/socket server; the [device-module example](../../../../health-codec-node/examples/clarius-devices.mjs) reads a host-only JSON configuration path from `HEALTH_CODEC_CLARIUS_CONFIG`. Keep that credential-bearing file outside source control. The native server test fixture uses a separate synthetic C library.

## Install and bootstrap only what is selected

1. Install `health-codec` and, for this route only, `health-codec-node`. Obtain your platform's [Cast 13.1 release](https://github.com/clariusdev/cast/releases/tag/v13.1.0) separately. The library does not download/distribute the SDK or optional peers. The manufacturer publishes Windows x64, Linux x64/aarch64, macOS arm64 and mobile artifacts; this desktop host accepts 64-bit little-endian Windows/Linux/macOS only. Windows x64 is the native ABI/runtime tested here. Other platform/App/probe acceptance remains pending.
2. Supply absolute `pythonExecutable` and `libraryPath`, plus the trusted exact library `librarySha256`. Keep runtime dependencies beside the library/as required by its publisher. Linux 13.1 requires Ubuntu22.04/ICU70 per release notes; no operating-system dependencies are installed automatically. Match Python/platform architecture to the runtime. A filename/hash alone is not a version query: the host must select the actual 13.1 ABI. `runtimeVersion` remains null because these exports provide no SDK-version getter.
3. Create/select an existing writable absolute `storeDir` for SDK security keys. Configure literal App casting `address`, `port` and an explicit authorized `certificate`. No certificate, research bypass, endpoint discovery, probe selection or security-key directory is invented. The App must already be running with the desired connected probe and relevant feature entitlements.
4. Pin `source: {targetUserId, connectionId, deviceId, transport:'native'}` in your server/backend configuration. These labels retain ownership context; they do not authenticate a patient or attest a physical probe serial. Common `.start({})` rejects additional setup fields, so remote input cannot replace your executable, library, address, certificate, owner or limits. Keep credentials out of logs, saved examples and package source.

`inspectClariusCast({pythonExecutable,libraryPath,librarySha256})` explicitly loads the selected C library in a child and calls only `castDefaultInitParams`. It checks selected exports, zero defaults and eight structure layouts without `castInit`, graphics initialization or connecting. Its result includes `runtime`, `defaultInitZero` and a process close receipt. This is not a probe/connection readiness test.

`openClariusCast(nativeOptions)` initializes the SDK and requests one explicit connection. It resolves only after `CusConnectFn`, valid stream ports, `swRevMatch === 0` and `castIsConnected() === 1`. A successfully accepted connect call alone is insufficient. No automatic retries, reconnects, controls, firmware changes, probe scans or keepalives are performed. A software-revision mismatch rejects and cleans up. Partial native initialization is destroyed even if setup fails.

## Native tools and expected outputs

```js
const native = probe.api.connection();
const info = await native.probeInfo(); // version, elements, pitch, radius, frequency.
const status = await native.status(); // Native queue/connection counters.
console.log(native.runtime.structures.CusRawImageInfo.offsets.samplingRate);
console.log(native.stats()); // Local pipe/process counters, no SDK request.
```

| Native method / field | Expected result |
| --- | --- |
| `read()` | One complete `ClariusCastEvent`, or null after a bounded empty queue wait. Null is not EOF. No background drain or JS frame history. |
| `probeInfo()` | All native signed-int fields: `version` (1 original,2HD,3HD3), `elements`, `pitch` (unit unspecified by header), `radius` (mm), `frequency` (Hz). Explicit query only. |
| `status()` | `received`, `delivered`, `retainedReadings/Bytes`, `reservedReadings/Bytes`, `highReadings/Bytes`, native integer `connected`. One explicit native connection/queue observation. |
| `stats()` | Local `pending`, `pendingOperation`, `stderrBytes`, `processExited`, `receiveBufferBytes`; no clinical data, credential or raw exception text. |
| `runtime` | Header version, trusted library hash, actual platform, pointer width, byte order, seven selected exports and all size/alignment/offset facts for eight structs; `runtimeVersion:null`, `vendorPythonImported:false`. |
| `connection` | Native `imagePort`, `imuPort`, `swRevMatch:0`; not a generated physical identity. |
| `source` | Host-pinned ownership labels; not sent to the SDK. |
| `close()` | Idempotent promise with native disconnect request/callback and destroy statuses (null if unavailable), `callbacksDetachedByDestroy`, `forced`, `processExited`, and zero retained queue counters. |

All these methods/types and native event fields have concrete declaration/JSDoc hints. A single pipe request may operate at a time. Native read/status/probe queries that overlap reject `busy` without closing the current request. Do not mix native reads with an active common stream. Common cancellation closes its owned native session; a late result cannot resume delivery. Failures carry sanitized codes and, where available, exact `nativeStatus` and `closeResult`; native text is not embedded in thrown messages. SDK `errorFn` strings are retained as bounded diagnostic events and can be sensitive if your downstream app logs them.

The host uses the same complete receive structures and units as [the Cast callback guide](../../../docs/imaging/CLARIUS-CAST.md): processed/raw/spectral bytes, all ten TGC slots, all tagged positions, native IMU, image-ready/freeze/button/progress/error observations. Signed int64 clocks are bigint, even when they fit number. Spectral blocks have no invented source timestamp. No quaternion normalization, filtering, scaling, endian reinterpretation, scan conversion, decoding or calibration is introduced. The Cast-header earth-field-normalized magnetometer label is kept separate from the recorded-file unit conflict.

## Queue, process and performance contracts

SDK callbacks run on SDK threads. They validate shapes/counts/byte products before dereferencing large payloads, reserve queue capacity under a short lock, snapshot native memory, then return. They never wait for Node/network consumers, serialize frames or call SDK teardown from inside a callback. Multiple simultaneous callbacks cannot oversubscribe the queue: in-flight reservations count against its limits. On callback corruption/overflow, a notifier wakes the owning process main loop for cleanup immediately, without waiting for another user read or the idle lease. There is no silent drop-oldest policy.

One requested `read` removes one queued event. While waiting for data, it sleeps on a condition variable. The shared pull bridge adds no prefetch or callback ring; paused consumers send no requests. The native SDK may continue receiving into the explicitly bounded queue, so slow/paused consumers can overflow and fail. The idle lease stops an abandoned process without a hidden keepalive.

The existing health-wire v1 is the only process/application format. Python writes frames only on demand, preserving bigint, exceptional doubles and typed bytes. This wire uses base64 for byte payloads: it is not shared-memory or zero-copy RF transport. Native pointer snapshot, wire encoding/decoding and JavaScript validation require ownership/serialization copies; no decoded recording-sized tensor is retained. Use raw-file range playback for large recordings or an explicit specialized host/transport when your continuous RF rate exceeds this contract. The browser-only source wrapper selected bundle is about10KiB and does not include the native backend.

| Option | Default | Bound / relationship |
| --- | --- | --- |
| `width`, `height` |640×480 | Each1..8192; ARGB output width×height×4 must fit frame cap before initialization |
| `maxFrameBytes` |4MiB |32MiB, checked before pointer copy |
| `maxPositions` |256 |1024 per frame; bounds pointer traversal and canonical wire nodes |
| `maxTextBytes` |16KiB |64KiB diagnostic UTF-8 bytes; invalid UTF-8 fails visibly |
| `maxBufferedReadings` |4 |64, including in-flight callback reservations |
| `maxBufferedBytes` |32MiB |1KiB..64MiB, payload plus metadata accounting |
| `readWaitMs` |100ms |1..1000ms; must be below request deadline |
| `connectionTimeoutMs` |10s |1ms..60s; below request deadline |
| `timeoutMs` |30s |1ms..120s per process request; timeout closes owned process |
| `disconnectTimeoutMs` |1s |1ms..10s; below close budget |
| `closeTimeoutMs` |5s |100ms..30s; kills a stalled native teardown |
| `leaseMs` |30s |1..60s idle; no implicit keepalive |
| Wire response |48MiB | Independent canonical wire budget, including encoding overhead |

Image queue accounting uses payload+1024 bytes+128 per tagged position; fixed events256 bytes, diagnostic text128+four bytes per Unicode scalar as a conservative estimate. These are accounting bounds, not exact interpreter heap measurements. Callback metadata is bounded independently of frame payload. Frame limits do not enlarge queue/HTTP budgets. The generic HTTP/server limits remain independently enforced.

Close marks the session closed, releases queued events, requests disconnect and waits for its callback, then destroys the SDK. Callback roots/library handles remain alive until process exit, including uncertain teardown; there is no manual unload under possible SDK threads. The parent kills the child if the cleanup budget elapses. `forced:true` reports missing/nonzero native acknowledgements or forced termination; `processExited:false` means exit was not yet confirmed at that receipt. The shared worker registry also owns the child during startup and server shutdown. A forced process exit does not prove the physical probe/App stopped imaging; this is a receive client and never implicitly changes that state.

## Evidence and remaining boundaries

The Windows13.1 SDK release archive was checked against its published SHA256. Its three installed headers match the independently pinned source hashes. A real library inspection and explicit **init/destroy without any endpoint** succeeded with both statuses0. No probe was opened and no vendor Python module was imported.

An original C++ test library compiled against those actual headers emits all nine initialization callback kinds from a real native thread, mutates borrowed buffers after return and exercises failures. All eight struct sizes/alignments and all69 field offsets (85 layout facts) agree with the Python ABI. Fifteen native-host checks plus seven shared wire/process checks and fourteen Cast regressions pass, including overflow, bad counts/pointers/layouts, revision mismatch, accepted-but-unfinished connections, partial-init cleanup, busy leases, abort/late data, idle expiry, failed disconnect and hung destroy termination. Browser source/callback handles, authenticated native worker HTTP, strict hints and an isolated offline two-package install also pass. No SDK binary or optional backend ships in either package.

This completes the selected **recording + metadata/IMU/TGC + Cast receive/native host** baseline. Actual probe/App/firmware/OS/device-mode/rate/geometry acceptance remains priority1,last. Solum is a separate access-gated OEM partnership/per-probe-certificate workflow; no Cast/Solum ABI equivalence is assumed. Archive decompression remains caller-selected. Cast raw-buffer availability/download, parameter queries/writes, control commands, capture authoring and direct image-ready buffer retrieval are not implemented by this receive-only host; ready notifications are preserved without inventing a pull function absent from the pinned header. The supplied-host callback route can retain additional host-native tools on `.api.connection()` without replacing its common getters. These boundaries remain recorded rather than being advertised as complete brand-wide coverage.
