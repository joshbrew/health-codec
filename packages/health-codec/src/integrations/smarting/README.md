# MBrainTrain SMARTING host-pinned numeric/marker LSL and canonical recordings

<!-- generated overview -->

[Driver directory](../README.md#eeg-and-brain-interfaces) · [Guide](../../../docs/eeg/SMARTING-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Observed numeric/marker LSL plus canonical BDF/XDF playback**

Actual liblsl/worker proofs and standard synthetic recordings. Real vendor exports, publisher/quality schema and hardware pending.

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

**Choose a route** · LSL feed. Expand the other options below for their setup and examples.

### LSL feed · `smartingLslSourceDevice`

#### Setup

Supply `input`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/SMARTING-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/SMARTING-AUDIT.md) as `setup`.

`input` uses `SmartingLslConfig { uid, sourceId, name, type, sampleRateHz, format, channels }`. `options` uses `SmartingLslOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { smartingLslSourceDevice } from 'health-codec/local/smarting';

const sensor = smartingLslSourceDevice(input, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `smartingLslSourceDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Stream names | `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `profile` | `channels`, `timestamps`, `sampleRateHz`, `streamId`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**profile** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('profile', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  onBatch(batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
  console.log(recording.latest(10));
} finally {
  clearTimeout(timer);
}
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('profile')) {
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
const live = device.subscribe('profile', {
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

## Other ways to connect or read

<details>
<summary>smartingLslDevice · LSL feed · health-codec-node/smarting</summary>

### LSL feed · `smartingLslDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/SMARTING-AUDIT.md) for the accepted values.

`config` uses `SmartingLslConfig { uid, sourceId, name, type, sampleRateHz, format, channels }`. `options` uses `SmartingLslNativeOptions { source, libraryPath }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { smartingLslDevice } from 'health-codec-node/smarting';

const sensor = smartingLslDevice(config, options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', {});

  const result = await device.getProfile();

  if (result.status === 'ok') {
    console.log(result.data.profile);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `smartingLslDevice` |
| --- | --- |
| Read once | `getProfile()` |
| Stream names | `profile` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `profile` | `channels`, `timestamps`, `sampleRateHz`, `streamId`, `sequence` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('profile', (data) => {
  console.log(data?.channels, data?.timestamps);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

#### Record numeric samples in batches

Keep the latest 4,096 samples per channel in memory. Each callback receives up to 100 samples per channel. A one-second wait or the end of the recording flushes a shorter batch. Replace the log with your storage call to keep the data.

**profile** · Use this for numeric channels on one clock. The recorder converts the source timestamps from seconds to milliseconds. Keep text markers, 64-bit integers and mixed layouts as complete readings.

~~~js
const recording = device.record('profile', {
  capacity: 4096,
  batchSize: 100,
  maxWaitMs: 1000,

  onBatch(batch) {
    if (batch.missed) console.warn('Overwritten samples', batch.missed);
    console.log(batch.timestampsMs, batch.channels);
  },
});

const timer = setTimeout(() => recording.stop(), 10_000);
try {
  const end = await recording.done;
  if (end.reason === 'error') throw end.error;
  console.log(recording.latest(10));
} finally {
  clearTimeout(timer);
}
~~~

#### Record complete readings

Supply an async `saveBatch(readings)` function that writes to your app’s storage. Each item keeps `data`, `raw`, source and receipt time. This saves groups of four readings and flushes the last two when ten arrive. The next read waits for each write.

~~~js
const pending = [];
let count = 0;

try {
  for await (const reading of device.stream('profile')) {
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
const live = device.subscribe('profile', {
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
2. For a recording, call `await recording.stop()` and check the returned reason. This waits for the last partial batch. Save any remaining history before dropping the recorder.
3. For the complete readings example, leave the loop with `break` and await the final write.
4. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.
5. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

</details>

<details>
<summary>smartingLslMarkerSourceDevice · LSL feed · health-codec/local/smarting</summary>

### LSL feed · `smartingLslMarkerSourceDevice`

#### Setup

Supply `input`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/SMARTING-AUDIT.md) for the accepted values. Pass the [connection or input settings](../../../docs/eeg/SMARTING-AUDIT.md) as `setup`.

`input` uses `SmartingLslMarkerConfig { uid, sourceId, name, type, sampleRateHz, format, channels }`. `options` uses `SmartingLslMarkerOptions`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { smartingLslMarkerSourceDevice } from 'health-codec/local/smarting';

const sensor = smartingLslMarkerSourceDevice(input, options);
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

| While connected | `smartingLslMarkerSourceDevice` |
| --- | --- |
| Read once | `getEvents()` |
| Stream names | `events` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `length` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.length);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
4. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

</details>

<details>
<summary>smartingLslMarkerDevice · LSL feed · health-codec-node/smarting</summary>

### LSL feed · `smartingLslMarkerDevice`

#### Setup

**Node host** · `health-codec-node` requires koffi@3.3.3, liblsl and a running publisher.

Supply `config`, `options` when creating the driver. See the [driver guide](../../../docs/eeg/SMARTING-AUDIT.md) for the accepted values.

`config` uses `SmartingLslMarkerConfig { uid, sourceId, name, type, sampleRateHz, format, channels }`. `options` uses `SmartingLslMarkerNativeOptions { source, libraryPath }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { smartingLslMarkerDevice } from 'health-codec-node/smarting';

const sensor = smartingLslMarkerDevice(config, options);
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

| While connected | `smartingLslMarkerDevice` |
| --- | --- |
| Read once | `getEvents()` |
| Stream names | `events` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `clockCorrection`, `read`, `readWithRaw`, `readFramesWithRaw`, `readFrame`, `close` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `events` | `length` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.length);
  return ++count < 10;
});

const end = await live.done;
if (end.reason === 'error') throw end.error;
~~~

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
4. Closing an inlet leaves an external publisher running. Stop any separate outlet you own.

</details>

<!-- end overview -->

[integration.json](integration.json) lists protocol and shared source pointers.
[../../../SMARTING.md](../../../docs/eeg/SMARTING.md) documents all expected I/O and limits.

- `lsl/types.ts`: observed pins,selections and conditional Float32/Float64 data types.
- `lsl/config.ts`: immutable host mapping and checked original descriptor/XML.
- `lsl/device.ts`: shared owned inlet snapshots and one EEG/motion/profile cursor.
- Core: `health-codec/local/smarting`;optional Node:`health-codec-node/smarting`.

Host-pinned observed numeric LSL route,not a universal schema or hardware driver.
Selected baseline3/3 implemented. Shared backend remains optional.

`lsl/markers.ts` in core and `smartingLslMarkerDevice` in Node add exact observed
opaque string/int32 event handles. [Marker/recording contracts](../../../docs/eeg/SMARTING-MARKERS-RECORDINGS.md) describe
canonical BDF/XDF reuse,raw clocks/codes and remaining SDK/radio/UDP/status gates.

[Final selected scope audit](../../../docs/eeg/SMARTING-AUDIT.md) records source/model/resource dispositions
and SDK/radio/status requirements. Native channel name fallback is checked;
explicit label takes precedence. ProComp next;physical acceptance priority1,last.

<!-- generated driver guide -->

## SMARTING selected direct baseline

The selected direct baseline is complete, **3/3 steps**: numeric LSL with explicit
EEG/motion mapping; opaque marker inlets and canonical recording interoperability;
and this final model, source, control and resource audit. These are concrete data
routes. Direct SDK/radio control and vendor-specific stored status/loss schemas
remain requirements listed below; no hardware acceptance is implied.

## Implemented access

| Route | Canonical access | Exact scope |
| --- | --- | --- |
| Observed numeric LSL | `smartingLslSourceDevice` / Node `smartingLslDevice` | Host-pinned actual UID/source/name/type/rate/rows; Float32/Float64; literal EEG and gyro/accelerometer/magnetometer selections; all extra rows available through raw and `getProfile()`. |
| Observed marker LSL | `smartingLslMarkerSourceDevice` / Node `smartingLslMarkerDevice` | Single irregular `Markers` row. Opaque string codes follow the vendor's functional example; Int32 is explicit interoperability. `getEvents()` retains empty/zero/held/Unicode/NUL codes and source times. |
| Standard BDF | Existing `openEdf` / `edfDevice` with `format: 'bdf'` | Exact host index/label mapping, signed24 counts/all native rows/header metadata and optional file-defined calibration; standard TAL text, finite cursor and owned cleanup. No guessed vendor status masks. |
| Standard XDF | Existing `readXdf` / recording worker | Typed native stream chunks, original XML, missing-timestamp masks, independent clock observations, unknown chunks and completeness evidence. No duplicate brand parser, reconstructed times or automatic synchronization. |

The two SMARTING factories share `health-codec/local/smarting`; the two Node
factories share `health-codec-node/smarting`. The file routes use existing
`health-codec/files/edf`, `files/edf-device` and `files/xdf` entries. All expected
I/O types and examples are documented in [SMARTING.md](../../../docs/eeg/SMARTING.md) and
[markers/recordings](../../../docs/eeg/SMARTING-MARKERS-RECORDINGS.md). Native tools stay under
`.api.connection()` with the concrete supplied inlet type. No aliases or extra
application wire format are introduced.

## Metadata correction

The native LSL reader accepts channel `name` when `label` is absent. The final
review found that SMARTING's original checks did not compare that fallback field
with the pinned row label. Both numeric and marker adapters now recognize and
check `name`-only metadata. Contradictory/duplicate names fail before data pulls;
the owned inlet is closed. An explicit label takes precedence when both exist,
matching the native reader. Original XML retains both fields and unknown metadata.
No row name is used to infer physiology or a device model.

Explicit empty/malformed known declarations remain rejected by the strict XML
profile. Absent channel metadata can still use explicit observed native fallback
pins. The selected profile is deliberately stricter than accepting arbitrary LSL
XML: namespace/attribute/entity and known-field ambiguity checks remain in place.

## Current model review

These are vendor product descriptions, **not accepted device profiles**. The API
does not turn them into default channel counts, montage, units, stream encoding,
sample rates, clock corrections, sensor orientation or control commands.

| Family | Public capability relevant to route selection | Boundary |
| --- | --- | --- |
| Classic SMARTING | Separate classic Windows streamer/SDK listings and classic support FAQs. | No current classic SDK ABI, exact serial frame or universally valid montage is inferred. |
| [SMARTING S](https://mbraintrain.com/smarting-s/) | 16 EEG channels, 250/500Hz and accelerometer; PC workflow. | Bluetooth version/product count does not specify protocol bytes or current outlet metadata. |
| [PRO](https://mbraintrain.com/smarting-pro-32/) | 32-channel line; advertised wireless rates up to 1000Hz and on-device rates up to 2000Hz; motion and configurable acquisition modes. | On-device and wireless rates are distinct. Actual active rows/ExG mode and publisher processing need observed declarations. |
| [PRO X](https://mbraintrain.com/smarting-pro-x/) | 64-channel line; wireless up to 1000Hz and on-device up to 4000Hz, including configurable bipolar rows and motion. | Do not add eight extra EEG channels to the advertised total or assume identical raw/cleaned outlets. |
| [Smartfones](https://mbraintrain.com/smartfones-eeg-headset/) | 11 EEG positions, used with compatible S/PRO/PRO X amplifiers. | Headgear is not a separate Bluetooth/SDK device or automatically observed eleven-row outlet. |
| [Spectra](https://mbraintrain.com/smarting-spectra-hyperscanning/) | Multi-person system; page describes a 16-channel platform and software use with PRO/PRO X. | Product name does not select one width, publisher schema or common source clock. Each actual outlet and participant attribution remains explicit. |

The API retains every native row even when no common getter is mapped to it.
Additional bipolar/ExG physiology, impedance, battery and quality meanings are
not inferred from channel names or product pages. Unsupported common projections
do not remove access to those raw/profile rows.

## Control, export and access dispositions

| Area | Current disposition and requirement |
| --- | --- |
| Direct SDK/CLI | Access required: exact authorized headers/runtime version, architecture, callbacks, error and lifetime/threading contracts. Public SDK listing/email form is not an ABI. No placeholder success or bundled SDK. |
| Serial/Bluetooth hardware protocol | Specification required: exact frames, counters, CRC, layouts, commands and ownership. COM pairing and Bluetooth product descriptions do not supply these bytes. |
| UDP/TTL/UTC triggering | Specification required for command/payload/time semantics before adding a sender or decoder. No default port, packet encoding, trigger width or UTC mapping is guessed. LSL marker reception is independently implemented. |
| Device/SD transfer and configuration | Actual host-owned files can use canonical standard readers. No remote disk selection, formatting, storage-management or acquisition-control command is added. |
| BDF status/loss and native file variations | Exact model/version schema and fixtures required. Standard counts, TAL text, headers and rows remain accessible without interpreting undocumented status words. |
| XDF/EDF conversion | Existing import is separate from conversion. No lossless converter or recovery of lost precision/marker timing is claimed. |
| Clock/loss/processing | Original clocks, repeats and queue evidence stay native. No UTC, synchronization, exact loss, interpolation, fill mask, ASR state or source filter reversal is invented. |

The [vendor download page](https://mbraintrain.com/download/) still exposes SDK
email and detailed-guide role checks. No form was submitted, account invented,
private download accessed or vendor code/recording redistributed. Public workflow
pages are useful scope evidence; a missing exact contract remains explicit rather
than being filled with a synthetic SDK or guessed protocol implementation.

The vendor's [data-loss guidance](https://support.mbraintrain.com/faq/data-loss-monitoring)
describes Android repeated-last-sample behavior and app counters. Flatlines or
repeated codes alone do not establish which samples were filled or how many were
lost. Its [format guidance](https://support.mbraintrain.com/faq/file-format-data-storage)
supports BDF/XDF selection without defining every stored status/clock field.

## Resources, threading and evidence

Construction/import stays inert. Explicit Node starts reuse one existing optional
isolated liblsl host per selected outlet. The core adapter can run in a browser
worker or use an explicitly supplied gateway. Existing async bulk I/O, shared
profile snapshots and pull/abort/late-ready/cleanup owners remain canonical.
There is no new global poller, sample history, backend, SDK download/install hook
or per-sample worker message. The authenticated acquisition worker and HTTP/socket
handles keep canonical health wire v1.

Defaults/maxima remain documented in the route guides: all native rows count
toward sample/value and retained backing/output limits; strings and marker-event
caps fail visibly instead of truncating. LSL processes/FFI and format readers have
their own explicit bounds. Caller-retained history and OS/native buffers are
outside JavaScript output caps; this is not a total-heap or hard-real-time guarantee.
Closing an inlet/file does not claim the remote device stopped acquiring.

The final focused pass records **39 checks**: 28 core including two new metadata
regressions and two standard-file checks, four Node/server checks, four actual
liblsl C outlet/inlet formats using `name`-only channels, one real browser worker,
one actual offline core/Node install and one source/route audit. Strict core/Node
consumers and package/catalog/credential checks pass. Earlier 97-check numeric
and 36-check marker/recording increments retain their original historical evidence.
All native sources and standard files are synthetic; no physical headset or
vendor SDK/recording was used.

The selected baseline is complete. Remaining SDK/radio/UDP/status specifications
and actual model/runtime/OS/firmware, metadata, units/calibration, processing,
source clocks/loss and sustained throughput acceptance stay explicit under
priority 1,last. Priority 6 advances to **ProComp**, then HeartMath.
