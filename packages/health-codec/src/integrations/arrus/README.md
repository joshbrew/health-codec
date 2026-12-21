# ARRUS ultrasound RF/IQ host-output bridge

<!-- generated overview -->

[All drivers](../README.md) / [Imaging and ultrasound](../README.md#imaging-and-ultrasound) · [Detailed guide](../../../docs/imaging/ARRUS.md) · [API reference and types](#api-reference-and-types)

**Read ultrasound samples from a research system.** Supply radio-frequency or paired I/Q data from your ARRUS application or the optional Python exporter.

**External resources** · [ARRUS source](https://github.com/us4useu/arrus/tree/09799e6bd2155e4d1c6e44e7db51bc974f5772f8)

<details>
<summary>Supported formats and testing limits</summary>

Explicit RF/IQ host envelopes, TCP/TLS, optional Python exporter

Synthetic NumPy, framing and worker proof. Actual ARRUS runtime, GPU and scanner acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Imaging](#setup) | App-supplied data · Core | Read, subscribe, save messages |
| [Imaging](#option-1) | Host session · Node | Read, subscribe, save messages |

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

### Imaging · App-supplied data · `arrusDevice`

#### Setup

[Find the connection settings and examples](../../../docs/imaging/ARRUS.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. |
| `setup` | The input needed by your data source. Pass an empty object if the app has already configured the source. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options, setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { arrusDevice } from 'health-codec/clinical/arrus';

export async function runSensor({ options, setup }) {
  const sensor = arrusDevice(options);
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

**What you should see** · The console shows the reading under `imaging`. Look for `header`, `strides`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `header`, `strides` |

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
  console.log(data?.header, data?.strides);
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

[API reference and types for `arrusDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Imaging · Host session · Node · arrusDevice</summary>

### Imaging · Host session · `arrusDevice`

#### Setup

**Node host** · `health-codec-node`.

[Find the connection settings and examples](../../../docs/imaging/ARRUS.md).

| Pass in | Where it comes from |
| --- | --- |
| `setup` | The value passed to the connection function when the driver starts. Include `endpoint`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ setup })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { arrusDevice } from 'health-codec-node/arrus';

export async function runSensor({ setup }) {
  const sensor = arrusDevice();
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

**What you should see** · The console shows the reading under `imaging`. Look for `header`, `strides`. The connection closes after the read.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Imaging | `device.getImaging()` | `'imaging'` | `result.data.imaging` | `header`, `strides` |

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
  console.log(data?.header, data?.strides);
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

[API reference and types for `arrusDevice`](#api-2)

</details>

<!-- end overview -->

See [integration.json](integration.json) for codec/native route pointers and [the guide](../../../docs/imaging/ARRUS.md) for setup, output hints, threading, release and acceptance boundaries.

This folder owns the independent ultrasound frame schema, metadata projection checks, binary envelope, bounded reader and familiar imaging definition. The Node package owns paused TCP/TLS and the explicitly selected Python CPU sender. It imports no ARRUS runtime and exposes no scanner-control path. Actual ARRUS/native device acceptance remains pending.

<!-- generated driver guide -->

## ARRUS ultrasound RF/IQ receive bridge

<img src="../../../assets/icons/arrus.svg" width="32" height="32" alt="Ultrasound acquisition bridge">

`health-codec/clinical/arrus` provides a dependency-free browser/worker codec and common imaging definition. `health-codec-node/arrus` adds a demand-driven TCP/verified-TLS receiver and the path to an optional Python sender. No import installs ARRUS, Python, NumPy, CuPy, CUDA or a manufacturer SDK. No code here opens an ultrasound session, uploads a sequence, enables voltage, starts/stops a scan or executes a pickle.

This is an independently defined **health-codec bridge**, not an ARRUS-native wire protocol or a universal ultrasound driver. A trusted host app already owning its authorized ARRUS session explicitly exports one selected CPU output. The receiver never sends acquisition/control messages back to it.

## JavaScript: one familiar imaging handle

```js
import { createHealthApi } from 'health-codec/api';
import { arrusDevice } from 'health-codec-node/arrus';
import { ultrasoundSamples } from 'health-codec/clinical/arrus';

const api = createHealthApi({ ultrasound: arrusDevice() });

const device = await api.start('ultrasound', {
  endpoint: { security: 'plain', host: '127.0.0.1', port: 9101 },
});
const result = await device.getImaging();
if (result.status === 'ok' && result.data.imaging) {
  const frame = result.data.imaging;
  const samples = ultrasoundSamples(frame); // owned typed scalar array
  console.log(frame.header.axes, frame.header.shape, frame.header.native);
}
await api.close();
```

`device.stream('imaging')` uses the same ordered cursor. `getImaging()` yields the next complete frame, including every channel of that chosen output; EOF yields null. The stream ends at EOF. One read can be pending at a time. There is no independent channel/heart-rate getter, fanout cache, prefetch, reconnect, polling or automatic resynchronization. Choose all desired channels from that same frame. Consumer idle time does not consume the active frame deadline.

The concrete native connection is available at `device.api.connection()`; its owned source/socket is at `.api.source.socket`. Reading that socket separately invalidates managed ordering. Remote HTTP clients receive data through the existing authenticated service; they do not receive the native socket or arbitrary scanner commands.

For TLS, select `security:'tls'`, provide the trusted `ca`, and set the expected `servername` when it differs from `host`. Server certificate verification is always enabled. `cert`/`key` enable mutual TLS. `adoptArrusSocket(socket,{security:'tls'})` additionally requires an already authenticated client peer. A listener, connection count, access policy and owner/patient association belong to the host; plain TCP is appropriate only for an explicitly chosen trusted boundary.

## Python: export an already-owned output

Locate the bundled sender without importing any backend:

```js
import { arrusExporterPath } from 'health-codec-node/arrus';

// Give this path to the existing Python app, or explicitly add its directory to PYTHONPATH.
```

In that host app, with an existing connected socket, CPU data buffer and the `ConstMetadata` **for the exact selected output**:

```python
from health_codec_arrus import ArrusSender

sender = ArrusSender(
    connected_socket, output_metadata,
    axes=["batch", "transmit", "channel", "sample"],  # inspect this pipeline first
    kind="rf", layout="logical", source_version=installed_arrus_version,
    sample_rate_hz=output_metadata.data_description.sampling_frequency,
)
callback = sender.callback(array_index=0, release=True)
cpu_buffer.append_on_new_data_callback(callback)  # raw buffer route, if this host owns final release
# Existing host acquisition lifecycle remains here.
# On teardown, stop/detach the host's callback path before closing the sender.
sender.close()
```

Those axis labels are an **example**, not an ARRUS-wide order. Inspect this actual output and its metadata; an upstream remap/transpose/downsampling/beamforming stage changes semantics. `layout` explicitly records `physical`, `logical`, `processed` or `unknown`; it does not perform a remap or establish a calibrated channel-to-element mapping. The sender requires matching shape, dtype and RF/IQ declaration. Rebuild the sender when that output metadata/layout changes; metadata is snapshotted and serialized once, not re-queried on each frame.

Both raw and processed buffer elements expose **`arrays[index]`** at the audited source pin. Raw `.data` is deprecated; a processed element's `.data` is its combined backing byte array. The canonical `sender.callback(...)` uses `.arrays`. For a processing output, pass the callback through that host pipeline's supported callback hook and supply the corresponding per-output metadata. Host processing/registration APIs are not wrapped or guessed here.

`release` is mandatory. With `release=True`, the callback owns final release and calls it in `finally`, including on copy/validation/overflow errors. Use `release=False` only when another explicit host stage owns final release after all consumers finish. Do not independently release a shared element twice. The package does not automatically register callbacks or take over ARRUS buffer/pipeline shutdown.

Alternatively, call `sender.enqueue(cpu_numpy_array)` directly and manage release yourself. It makes one owned C-order/little-endian copy before returning. CPU NumPy arrays only: GPU/CuPy inputs are rejected. Perform any GPU-to-host transfer and stream synchronization explicitly in the host, before enqueue. No implicit `.get()` or CUDA context is introduced.

## Expected data and metadata

| Field | Meaning and boundary |
| --- | --- |
| `kind` | `rf` or `iq` for the selected output; processed B-mode/cine/Doppler is not silently relabelled RF |
| `dtype` | `i16`, `u16`, `f32`, `f64`, `c64`, `c128`; all wire values are little-endian, C order |
| `shape`, `axes`, `strides` | 1–8 positive dimensions, explicit unique host axis labels including `sample`; strides count native values, not bytes |
| Complex IQ | `c64` = interleaved float32 real/imaginary; `c128` = interleaved float64; shape counts complex values |
| Real-storage IQ | Explicit `iq` axis of length two, in its supplied axis order; the host is responsible for the component convention |
| `sampleRateHz` | Optional output echo sample rate supplied by the host; not nominal ADC frequency, pulse repetition frequency or cine frame rate |
| `unit`, `clock` | Optional host assertions; no volts, calibrated amplitude, UTC, time-zero, sound speed correction or hardware clock is invented. The constructor clock is a static descriptor, not a generated per-frame timestamp |
| `sequenceIndex`, `droppedBefore` | Exact decimal strings local to this exporter; no conversion to an acquisition time or global device counter |
| `native` | Typed JSON value projection of the selected `ConstMetadata`, context, requested/native sequence, TX/RX parameters, probes/geometry, medium, output description, custom fields and constants |
| `raw.metadata`, `raw.samples` | Exact owned incoming JSON bytes and sample bytes; unknown JSON members are retained. These are not a Python object-memory image |

Native hints include nominal versus output sampling frequency; multiple probes; pulse frequency/periods/inversion; aperture masks or aperture descriptors; TX delays/focus/angles/placement; RX sample/depth/time ranges, padding, decimation and timing origin; event PRI, sequence SRI/repeats/TGC; probe manufacturer/model/pitch/curvature/lens/matching layer and source-derived positions/angles. Multiple-TX sets are explicitly tagged. Requested sequence, custom metadata, medium and constants retain their heterogeneous source projections. Additional/future class semantics require an audit; structural validation does not authenticate a class or prove vendor compatibility.

The Python projection retains qualified dataclass names. NumPy arrays in metadata become bounded JSON value lists; their individual Python object identities/strides/dtypes are not reconstructed. Nonfinite values use `$float`; large Python integers use `$integer`; finite float64 values outside the safe integral range use `$float64` with Python's exact hexadecimal float representation. No unknown-class `repr`, executable serialization, arbitrary object traversal or pickle fallback is used. Unsupported classes/complex metadata arrays fail explicitly; the host can supply an explicit documented JSON projection instead. NumPy complex **sample payloads** are supported separately as binary bytes.

`ultrasoundSamples(frame)` returns an owned Int16Array, Uint16Array, Float32Array or Float64Array. It performs endian adaptation on big-endian JavaScript platforms. It does not flatten channel meaning, split explicit IQ axes, remove padding, remap physical channels, scale ADC counts, filter, demodulate, beamform, scan-convert or construct an image. Nonfinite sample values and signed-zero bits remain in the raw bytes. Transformations belong in explicitly selected host DSP/worker/GPU stages.

## Bounded threading and lifecycle

The Python sender uses one socket-writing thread, one owned array copy per accepted frame and cached metadata bytes. Limits cover **queued plus in-flight** bytes/frames, including each frame's prefix, metadata and samples. Defaults: two pending frames, 128 MiB pending wire bytes, 64 MiB samples/frame, 1 MiB metadata/frame and a five-second socket write timeout. A producer exceeding a limit gets `ExportError('overflow')` by default. Only explicit `overflow='drop-newest'` permits loss; enqueue then returns False and increments `dropped`. Both policies expose gaps/counters, rather than silently claiming continuous acquisition. Observe `sender.stats`, particularly `error`, in the host: upstream callback wrappers can catch/log a callback exception themselves.

`sender.close()` interrupts pending writes and discards queued frames. It does not implicitly flush, retry, reconnect, stop acquisition or close the ARRUS session. A host needing drain/acknowledged persistence must build that separately; a socket send is not durable or clinical acceptance. The exporter owns the supplied socket only after construction succeeds; it sets the write timeout and closes that socket on teardown.

The browser-compatible receiver has one active read, no extra frame queue, a 30-second whole-frame deadline and fixed error diagnostics. Metadata is bounded and validated **before sample allocation/read**. It requests at most 64 KiB per source read and allocates the checked sample buffer once. `ultrasoundConnection(source,options)` supports another host-owned cooperative transport or file adapter through the same contract: return 1..requested owned bytes, or null only at EOF, and make `close()` unblock a pending read. Timeout/abort closes the owned source and fences late completion. This cannot repair an upstream source that ignores its cancellation/close contract.

The Node reader uses built-in paused net/TLS sockets and the same parser; native buffering plus one frame/metadata is bounded. Earlier complete frames remain readable before a later malformed frame/error. Truncated frames fail; no guessed resynchronization, network discovery, hidden listener or automatic recovery occurs.

## Existing worker HTTP/socket service

Trusted local module:

```js
import { arrusDevice } from 'health-codec-node/arrus';

export function createDevices() {
  return {
    ultrasound: {
      device: arrusDevice(),
      setup: {
        endpoint: { security: 'plain', host: '127.0.0.1', port: 9101 },
      },
    },
  };
}
```

Pass that local module to `startHealthDemoWorker` as described in [SERVER.md](../../../docs/api/SERVER.md), with explicit owner/device grants. The receiving work runs in that worker. Raw bytes and source metadata survive the shared wire codec. HTTP's generic envelope has its own limits and transport overhead; it is useful for integration/demoing, not a zero-copy ultrasound throughput claim. Large high-rate applications can supply their own worker/transport to the core source contract and consume binary frames directly.

## Wire format and source audit

Each frame: 8 ASCII magic bytes `HCUA0001`, uint32-LE metadata length, uint32-LE sample-byte length, exact UTF-8 JSON, then exact little-endian sample bytes. Header `protocol` is `health-codec-ultrasound/1`. No executable response, control channel, compression, checksum, auth or encryption is hidden inside the envelope. Use the explicit transport/host security boundary.

Reviewed 2026-10-24 against ARRUS branch `v0.14.x`, immutable commit [`09799e6bd2155e4d1c6e44e7db51bc974f5772f8`](https://github.com/us4useu/arrus/tree/09799e6bd2155e4d1c6e44e7db51bc974f5772f8). Audited metadata, framework buffer/release, processing buffer/callback, TX/RX, probe, device, medium and constant sources are pinned in [arrus-coverage.json](../../../evidence/coverage/arrus-coverage.json). Public documentation labelled 0.9 was not treated as a current runtime contract. Original source implementation is external and not redistributed in these packages.

Validation uses original synthetic metadata, independent CPU NumPy output, loopback TCP/mutual TLS and the worker-to-browser-compatible client. No actual ARRUS runtime, us4R/us4OEM hardware, GPU/CUDA session, clinical scanner, patient data, physical probe calibration or sustained device throughput was validated. Other ARRUS versions, compressed/packed hardware encodings, direct unremapped us4OEM interpretation, per-frame hardware trigger clocks, changing pipelines, full native object serialization and direct vendor scanner controls remain explicit follow-up work.

Final verification: **74 focused checks passed** (62 JavaScript and 12 Python), with strict core/Node consumer declarations. A fresh offline archive installation verified **136 public imports**, only three selected packages, zero optional backends/implicit downloads and packaged RF/IQ decoding/reading/exporter availability. All six package archive audits were free of bundled SDK/native libraries or mandatory third-party dependencies. [Evidence inventory](../../../evidence/coverage/arrus-coverage.json).

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Imaging · App-supplied data · Core · arrusDevice

`health-codec/clinical/arrus` · [Type declarations](../../../dist/clinical/arrus.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `arrusDevice(options)` | The driver to register as `sensor`. |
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
type Definition = ReturnType<typeof arrusDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  options: Parameters<typeof arrusDevice>[0];
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ options, setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof arrusDevice>;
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
<summary>Imaging · Host session · Node · arrusDevice</summary>

`health-codec-node/arrus` · [Type declarations](../../../../health-codec-node/src/arrus.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `arrusDevice()` | The driver to register as `sensor`. |
| `await health.start('sensor', setup)` | The connected `device`. Settings use `ArrusConnectOptions`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getImaging()` | `result.data.imaging` |
| `device.subscribe('imaging', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('imaging')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type Definition = ReturnType<typeof arrusDevice>;
type Settings = Parameters<Definition['setup']>[0];

type SensorInputs = {
  setup: Settings;
};
~~~

The typed function starts with `export async function runSensor({ setup }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures.

~~~ts
type DriverArgs = Parameters<typeof arrusDevice>;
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
