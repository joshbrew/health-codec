# Noraxon MR HTTP v1

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../docs/motion/NORAXON.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**MR HTTP v1 and host-mapped common handles**

Independent native scalar/vector/continuity tools and fixture HTTP proof. Licensed runtime and physical acceptance pending.

## What to install

Use Node.js 22.18+ to [build the local packages](../../../docs/start/QUICKSTART.md#build-the-local-packages). Run the install command in your app and adjust the path to the repository’s `release/` folder.

~~~sh
npm install ./release/health-codec-0.1.0.tgz
~~~

## Device API

Supply the inputs shown for your device. The table lists methods the driver supports across configurations. Check `device.capabilities()` for the metrics and commands registered for your setup. Permissions and firmware can further limit access.

### App-supplied data · `noraxonDevice`

#### Setup

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`options` uses `NoraxonOpenOptions { source, channelControl, url }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { noraxonDevice } from 'health-codec/local/noraxon';

const sensor = noraxonDevice(mapping, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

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

| While connected | `noraxonDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close` |

Match the selected MR channel list to your metric names. Keep its sampling rate and original channel identity with every signal. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Owned HTTP v1 types, codec, client and common factory. See [integration.json](integration.json) for protocol/public/shared pointers and [the authoritative guide](../../../docs/motion/NORAXON.md) for setup, data shapes, clocks, controls, optional LSL/server routing, validation and remaining gates.

Public import: `health-codec/local/noraxon`. HTTP acquisition/decode runs in JavaScript; the existing server worker provides isolation. No vendor SDK/runtime or old device-decoder package is imported. Native tools use `.api.connection().client`.

<!-- generated driver guide -->

## Noraxon MR HTTP v1

Independent JavaScript acquisition for the published MR HTTP contract. Import `health-codec/local/noraxon`; no Noraxon SDK, Python, LSL library, Unity, npm runtime dependency or automatic download is required. Browser fetch and Node fetch share this implementation. The existing acquisition-worker/server runs the HTTP/decode work away from the application thread.

This is a source-protocol implementation, tested against synthetic MR HTTP responses. Licensed MR, actual Ultium hardware, timing accuracy and sustained-throughput acceptance remain pending. It does not provide a direct Ultium radio/USB/BLE driver or decode every proprietary MR format.

## Source and software boundary

The audit pins [Noraxon/Noraxon-LSL](https://github.com/Noraxon/Noraxon-LSL/tree/73823d54fe220bc18f158dced203cc6d6369c99a), especially `mr_stream_client.py`, `sample_parse.py`, `stream_worker.py`, `timestamps.py`, `pc_clock.py`, `lsl_outlets.py` and `version.py`. [Coverage evidence](../../../evidence/coverage/noraxon-coverage.json) records Git blob hashes and the implementation/validation boundary. The vendor code is a reference; this package neither imports nor ships that bridge/backend. [Reference attribution](NOTICE.md).

[Noraxon's LSL setup guide](https://www.noraxon.com/article/lab-streaming-layer-lsl-integration-with-noraxon-ultium/) identifies MR **4.2026.4+**, Ultium firmware **11.39+**, an **Ultium Receiver**, and Ultium EMG, Core EMG and Ultium Motion (raw IMU and joint angles). It excludes earlier receivers. Those are the documented bridge prerequisites, rather than a claim of blanket brand/model compatibility. This adapter checks exact HTTP `ver:1` or `ver:"1"`; earlier/unversioned and future versions are explicitly unsupported until audited.

Enable **Software Setup → HTTP Streaming** in MR (default port 9220), enable **Sync Ultium and PC Clocks** if source timing is required, configure the desired MR measurement and start it in MR. `start()` attaches to this existing workflow. It never creates a subject, starts/stops/saves a measurement, changes RF/firmware settings, or requests offline lossless recovery.

## Discover native channel identities once

```js
import { createNoraxonClient } from 'health-codec/local/noraxon';

const mr = createNoraxonClient({ url: 'http://127.0.0.1:9220' });

try {
  console.table((await mr.getHeaders()).data.headers);
} finally {
  await mr.close();
}
```

Use the exact `index`, `id` and `type` below. Multiple channel types may share the same sensor ID. Indices are native nonnegative integers; no numbering conversion or automatic name-based metric selection occurs.

## Familiar typed handles

```js
import { createHealthApi } from 'health-codec/api';
import { noraxonDevice } from 'health-codec/local/noraxon';

const health = createHealthApi({
  board: noraxonDevice(
    {
      emg: [{ index: 0, id: 'REPLACE_WITH_NATIVE_ID', type: 'real.emg' }],
      accelerometer: [
        { index: 1, id: 'REPLACE_WITH_NATIVE_ID', type: 'vector3.accel' },
      ],
    },
    {
      url: 'http://127.0.0.1:9220',
      channelControl: 'enable-all',
      source: {
        targetUserId: 'authorized-owner',
        connectionId: 'capture-1',
        deviceId: 'ultium-registration',
        transport: 'http',
      },
    },
  ),
});
const board = health.device('board');
await board.start({});

try {
  for await (const result of board.stream('emg')) {
    if (result.status !== 'ok') break;
    await consume(result.data.emg, result.raw);
  }
} finally {
  await board.disconnect();
}
```

Literal mappings generate specific getters and type hints: this example offers `getEmg()` and `getAccelerometer()`. There is no `getEeg()` without an EEG mapping. Dynamic optional mappings cannot promise a getter exists. Explicit other metric keys are `eeg`, `ecg`, `eog`, `ppg`, `eda`, `temperature`, `pressure`, `bloodPressure`, `respiration`, `heartRate`, `hrv`, `oxygenSaturation`, `gyroscope`, `magnetometer`, `activity` and `power`. Use `activity` for selected biomechanical angles and `power` for host-selected force/torque/power channels. These labels express the host's intended meaning; they do not claim a connected sensor provides every metric. No heart-rate/HRV or clinical result is calculated from EMG.

Each common read consumes **one aggregate MR response**, then selects the mapped channels. All native channels remain in `result.raw`. Different metric getters share one exclusive cursor; concurrent readers are rejected, and a later getter reads a later native response. To consume simultaneous modalities, process the one result's complete `raw.channels` rather than starting independent getters/pollers for each modality. Neither the common layer nor this adapter adds a sample ring or retains an unlimited history.

## Native tools and exact output

`openNoraxon(options)` performs setup and returns the same typed connection used by the common factory:

```js
import { openNoraxon } from 'health-codec/local/noraxon';

const source = await openNoraxon(options);

try {
  const result = await source.read(); // NoraxonReading | null; null means idle
  console.log(source.metadata(), source.client.stats());
} finally {
  await source.close();
}
```

After common setup, `board.api.connection()` exposes `read()`, `metadata()`, `close()`, `source` and `.client`; `board.api.stats()` reports common pulls/empty/ignored/delivered counts, and `.api.lastCloseResult` retains the close report. `metadata()` returns an owned copy; readings share deeply frozen header snapshots until refresh, avoiding a large header-graph copy on every sample pull.

| Native tool | HTTP call | Expected result |
| --- | --- | --- |
| `getHeaders()` | `GET /headers` | `{data:{ver,headers},raw:{json,text}}` |
| `getSamples()` | `GET /samples` | `{data:{channels},raw:{json,text}}` |
| `enableAll()` | `GET /enable/all` | Native JSON object, preserved text/object |
| `disableAll()` | `GET /disable/all` | Native JSON object, preserved text/object |

The low-level client offers the two controls only with `allowControl:true`. `openNoraxon` enables these tools if `channelControl:'enable-all'` or `allowControl:true` is explicitly set. `channelControl:'external'` makes no setup mutation. Enable/disable affect **MR's global HTTP stream**, not an isolated subscription. Setup can explicitly enable all channels; **close never automatically disables all**, because that could disrupt another consumer. Use `disableAll()` only when the host owns that global workflow. No control is retried. A dispatched control that fails has `NoraxonError.outcome:'unknown'`; confirm MR state before choosing any further action.

`NoraxonReading` contains `source`, local `sequence`, full header/sample response envelopes and `channels`. Each channel contains:

- Native `header`: `index`, `id`, `name`, `type`, `device`, `units`, `samplerate`, optional `timestamp0_pc_us` and `ppm`, plus native extra fields.
- Native `sampleindex`, owned `Float64Array values`, `components`, `sampleCount`, continuity diagnostics and optional timing model.
- Unmodified parsed native `raw` block; top-level raw response `json` retains unknown fields and `text` retains exact decoded UTF-8 JSON, whitespace, number spelling and signed zero.

`real.*` has one component; `vector3.*` is flat interleaved XYZ with three values per logical sample. Incomplete vectors fail rather than truncating. Units and numeric values are unchanged: no float32 narrowing, axis rotation, calibration, normalization, filtering or unit conversion. Untimed channels are retained. Unknown channel types remain opaque numeric arrays (`components:null`, `sampleCount:null`, continuity `unknown`) through native reads, with no guessed dimensions; common mappings require an audited scalar/vector prefix. Non-numeric/vendor object payloads need a separately audited codec and currently fail explicitly. Empty blocks may omit `sampleindex`; they do not receive invented indices. An all-empty response makes `read()` return null.

Known indices/timestamps must be safe nonnegative integers; invalid numbers, nonfinite JSON values, missing required metadata, ambiguous versions and malformed blocks fail explicitly. Unknown JSON numbers are ordinary JavaScript numbers; use exact `raw.text` if a vendor extension needs integers beyond JS's exact numeric range. No alternate persistence format is added: the existing canonical health wire preserves typed arrays, response graphs and signed zero across workers/HTTP.

## Clocks, continuity and refresh

The native model is:

```text
MR PC microseconds(n) = timestamp0_pc_us + n * (1_000_000 / samplerate) * (1 + ppm / 1_000_000)
```

This is the **MR host's QPC domain**. It is not Unix/UTC, browser `performance.now()`, or an LSL timestamp. The output carries native t0/ppm and `samplePeriodUs`, an attribution-scoped `clockId` and model `revision`; it does not fabricate timestamps in another domain. Missing/null `ppm` follows the vendor bridge's zero-ppm fallback. Missing/null t0 yields `timing:null`, even if sample rate is known.

Header refresh runs only during a consumer's `read()`, default every 2000ms. Any channel set/index/ID/name/type/device/units/sample-rate change fails `descriptor`; stop and explicitly set up the new source instead of silently following another configuration. Timing field changes increment revision and replace the raw model. No continuity-preserving t0 rewrite or smoothing is applied. A refresh can legitimately change projected time; callers can inspect consecutive raw header snapshots/revisions.

Independent per-channel high-water diagnostics identify `first`, `contiguous`, `gap`, or `backward`, with expected index and signed delta. Backward/duplicate data is retained and never rewinds the high-water mark. A backward block may mean overlap, reset, wrap or a changed acquisition; the adapter does not guess which, reorder data, fill gaps or unroll counters. Local response sequence is not a hardware sample counter. HTTP collection cannot recover radio losses or prove the source's finite buffer retained all data while the client was idle.

## Compute, limits and lifecycle

Construction/import is inert. Default sample pacing is 8ms between caller-driven pulls; `sampleIntervalMs:0` disables that spacing for measured hosts. Empty common pulls use existing bounded backoff. There is no hot 2ms idle loop, prefetch, background timing thread, automatic reconnect or hidden cross-device queue. JSON validation uses nesting-sized scratch storage; mapped channel lookup uses precomputed index sets. Headers are frozen once per refresh; typed sample arrays are created once per aggregate reading and reused by common projections. No expensive per-sample timestamp array is created.

Each native HTTP operation owns one deadline over fetch, body reading, UTF-8/JSON parsing and validation. Default `timeoutMs:5000` (range1–300000), `closeTimeoutMs:2000` (1–30000), `maxBytes:4194304` (128–16777216), `maxNodes:262144` (1–1048576), `maxDepth:32` (1–64). At most1024 headers and4096 blocks per response. A read that refreshes headers has two sequential HTTP operations, each with its own deadline. Decoding is synchronous within the bounded body; use the worker-hosted route for larger streams. Limits prevent unbounded allocations, but memory includes parsed JSON, exact text and the owned Float64 projections.

Abort/deadline/schema/format/HTTP/transport failures terminate the connection and cancel the body; no later response can reopen it. Pre-abort and busy rejection dispatch nothing. `close()` also interrupts pacing and returns `{forced}`; `forced:true` means an injected/uncooperative fetch has not settled before the cleanup deadline. No code can forcibly terminate arbitrary host JavaScript; the host must supply an abort-compliant fetch or isolate/terminate its worker. Error text omits response bodies, subject metadata, URLs and underlying exception messages; numeric HTTP status and sanitized error codes remain available on native errors. Common reads use the existing source-error representation.

One connection owns its local cursor. The host must coordinate other connections/processes and external MR/LSL consumers; there is no machine-wide source ownership lock or proof of patient consent. Never allow an untrusted HTTP setup body to choose the MR endpoint or source owner.

## Existing server and browser routes

The included [trusted registration](../../../../health-codec-node/examples/noraxon-devices.mjs) uses `context.source('board','http')`; set `NORAXON_MR_URL` on the host and replace the channel ID from `/headers`. Start it with `startHealthDemoWorker({moduleUrl,ownerId,deviceIds:['board'],allowedOrigins:[appOrigin],sockets:false})` as in [SERVER.md](../../../docs/api/SERVER.md). HTTP fetch/decode and acquisition then run in the worker; the browser uses `connectHealthServer(url,{token})` and the same `getEmg()`/`stream('emg')`. Source attribution comes from the authorized server context, and remote setup cannot retarget it. A backend can plug the same registration into the existing request/response or socket adapters. The optional WebSocket backend is installed only if that route is selected.

Direct browser fetch requires MR's actual CORS policy and browser secure-context/local-network permissions to permit the request. Those have not been validated against real MR. HTTPS pages may block plain HTTP. When blocked, run the host worker beside MR and use the existing authenticated gateway; no `no-cors`, token-in-URL or insecure browser flags are required. Browser proof uses an actual module worker with controlled same-origin HTTP fixtures; it does not establish vendor CORS support.

## LSL, UDP and SDK boundaries

The vendor LSL bridge publishes one outlet per timed HTTP channel, scalar or XYZ float32, with source ID `noraxon_mr_{index}_{id}_{type}` and channel/device metadata. Its published timing implementation converts the **same-PC** QPC clock to LSL and can apply continuity-preserving model changes. Existing `health-codec-node` LSL discovery/exact UID selection, native inlet and gateway can consume those outlets; install the vendor bridge and the explicit existing LSL backend only if choosing that path. No new Noraxon-specific LSL parser or bundled Python backend is added here. Its float32 conversion/timestamp adjustments have different provenance from direct HTTP Float64/raw-text acquisition. Do not compare those clocks across machines by subtracting arbitrary local `performance.now()` values.

The separately published [MR4.2+ Unity UDP example](https://github.com/Noraxon/Noraxon-Unity-Plugin/tree/97089e5e7878d7e897c8816947778281be130803) was audited as a candidate. Its parser reads only a minimum304-byte prefix, infers quaternion w from XYZ, applies Unity coordinate transforms and leaves frame count undecoded. It does not establish a complete generic EMG/IMU/landmark packet contract. This package does not present that example as a lossless native UDP decoder. Acquire SDK/direct radio, historical HTTP variants, native MR/C3D/CSV imports, offline recovery and a complete verified UDP format remain separate work.

## Validation

18 core checks plus one real HTTP/acquisition-worker/authenticated-server check pass. The browser module-worker/fetch proof verifies scalar/vector projections, native QPC model, exact response text, signed zero and structured cloning. Public compiler consumers verify positive/negative getter, native-tool and expected-output hints. Package/import/icon audits check optional-backend boundaries. No licensed MR instance, physical sensor, real vendor CORS, source clock accuracy or sustained clinical/hardware throughput is claimed.
