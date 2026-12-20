# ARRUS ultrasound RF/IQ host-output bridge

<!-- generated overview -->

[Driver directory](../README.md#imaging-and-ultrasound) · [Guide](../../../docs/imaging/ARRUS.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Explicit RF/IQ host envelopes, TCP/TLS, optional Python exporter**

Synthetic NumPy, framing and worker proof. Actual ARRUS runtime, GPU and scanner acceptance pending.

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

**Choose a route** · App-supplied data · Host session. Expand the other options below for their setup and examples.

### App-supplied data · `arrusDevice`

#### Setup

Supply `options` when creating the driver. See the [driver guide](../../../docs/imaging/ARRUS.md) for the accepted values. Pass the [connection or input settings](../../../docs/imaging/ARRUS.md) as `setup`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { arrusDevice } from 'health-codec/clinical/arrus';

const sensor = arrusDevice(options);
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

| While connected | `arrusDevice` |
| --- | --- |
| Read once | `getImaging()` |
| Stream names | `imaging` |
| `device.api` | `connection` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `imaging` | `header`, `strides` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>arrusDevice · Host session · health-codec-node/arrus</summary>

### Host session · `arrusDevice`

#### Setup

**Node host** · `health-codec-node`.

Include `endpoint` in `setup` (`ArrusConnectOptions`).

~~~js
import { createHealthApi } from 'health-codec/api';
import { arrusDevice } from 'health-codec-node/arrus';

const sensor = arrusDevice();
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

| While connected | `arrusDevice` |
| --- | --- |
| Read once | `getImaging()` |
| Stream names | `imaging` |
| `device.api` | `connection` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `imaging` | `header`, `strides` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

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

Final verification: **74 focused checks passed** (62 JavaScript and12 Python), with strict core/Node consumer declarations. A fresh offline archive installation verified **136 public imports**, only three selected packages, zero optional backends/implicit downloads and packaged RF/IQ decoding/reading/exporter availability. All six package archive audits were free of bundled SDK/native libraries or mandatory third-party dependencies. [Evidence inventory](../../../evidence/coverage/arrus-coverage.json).
