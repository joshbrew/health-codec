# Bertec force plates SDK2.57

<!-- generated overview -->

[Driver directory](../README.md#gaze-and-motion) · [Guide](../../../docs/motion/BERTEC-AUDIT.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**SDK2.57 supplied/native host → force/torque/common/server**

Selected ABI, controls and cleanup baseline checked. SDK/device/platform acceptance pending.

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

### App-supplied data · `bertecSourceDevice`

#### Setup

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`mapping` uses `BertecMapping`. `input` uses `BertecSourceOptions { source, serialNumbers }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bertecSourceDevice } from 'health-codec/local/bertec';

const sensor = bertecSourceDevice(mapping, input);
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

| While connected | `bertecSourceDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `command`, `close` |

Select plates by serial number. Keep each plate’s force and torque axes together with its sample rate and unit. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

## Other ways to connect or read

<details>
<summary>bertecDevice · Host session · health-codec-node/bertec</summary>

### Host session · `bertecDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the compatible Bertec library.

Map the channels or records you need to metric names. The mapping determines which readings the handle offers. Choose `metric` from `device.capabilities().read` and pass its query as `request`. Use `undefined` for a read with no options.

`mapping` uses `BertecMapping`. `input` uses `{ profile, source, libraryPath, serialNumbers, pythonExecutable }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bertecDevice } from 'health-codec-node/bertec';

const sensor = bertecDevice(mapping, input);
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

| While connected | `bertecDevice` |
| --- | --- |
| Available readings | Choose from `device.capabilities().read` after setup |
| Stream names | Choose from `device.capabilities().stream` after setup |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close`, `stats`, `read`, `metadata`, `command` |

Select plates by serial number. Keep each plate’s force and torque axes together with its sample rate and unit. Inspect `device.capabilities()` after startup. On success, `result.data[metric]` holds the decoded value and `result.raw` keeps the adapter response.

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

</details>

<!-- end overview -->

Canonical folder for expected types,native memory codec and common source handles. See [guide](../../../docs/motion/BERTEC.md) and [integration.json](integration.json).

[../../../BERTEC-AUDIT.md](../../../docs/motion/BERTEC-AUDIT.md) records the final selected
baseline3/3,model/source/resource/server boundaries and remaining contracts.

Public core:`health-codec/local/bertec`. Optional native:`health-codec-node/bertec`. `types.ts` owns expected I/O,`codec.ts` the exact2.57 pack8 structures,`device.ts` common force/torque/activity/events/profile. Native loading and lifetime stay in the optional Node/Python folder. No vendor files are included.

<!-- generated driver guide -->

## Bertec final selected control audit

Reviewed 2026-11-01. **Selected baseline3/3 complete;overall partial/gated.**
The checked SDK2.57 Windows-x64 codec/native/common route now includes explicit
startup synchronization/gating,optional native averaging/lowpass policies and
readonly diagnostics. Priority8 advances to AMTI. Physical acceptance remains
priority1,last.

[Baseline workflow and full native fields](../../../docs/motion/BERTEC.md) ·
[Control I/O and mode table](../../../docs/motion/BERTEC-CONTROLS.md) ·
[Final machine-readable evidence](../../../evidence/audits/bertec-final-audit.json) ·
[Historical step2/3 evidence](../../../evidence/audits/bertec-controls-audit.json).

## Implemented contract

`health-codec/local/bertec` owns the exact2.57 pack8 decoder,expected native
types and common force/torque/activity/events/profile factory.
`health-codec-node/bertec` adds one optional isolated Python/ctypes owner.
No DLL,driver,Python installation or other native backend is downloaded or
required by an unrelated import. Registration validates host choices without I/O.

The entire discovered serial set must equal the host selection. Native device
order and channel descriptors are checked during acquisition. Force/torque
bindings require explicit serial,channel,unit and optional axis. Neither plate
geometry nor channel names establish calibration or a universal unit order.
The native `.api.connection()` remains available with concrete result hints;
there is one implementation and no alternative native alias.

All active native channels,Float32 values and finite flags,raw defined memory,
UInt64 timestamps/event/frame counters and sampled AUX/SYNC words are retained.
Undefined native memory,padding and unused slots are deliberately zeroed at the
native boundary and labeled `defined-fields-zero-padding`. The pure codec keeps
the bytes supplied by the host. NaN payloads remain available in raw bytes;
negative zero,nonfinites and counters above the safe-number limit remain visible.
No UTC epoch,loss count,cross-device alignment or delivery frequency is inferred.

Nine checked SYNC modes and five AUX modes are host-selected at startup.
NONE/NONE remains default;CLASSIC can explicitly drive the native reference
clock. Native preflight and exact meaningful readback are required. Startup
filter windows are bounded1–4096,with native disabling values preserved.
External-clock/filter conflicts reject before native access. Live mutation and
internal generator modes2/4 remain separately scoped.

The final metadata check requires every promised setting,proper native integer
ranges and finite control frequency. It does not reinterpret sample floats.
The native owner checks control/settings around each requested batch and closes
on observed drift before exposing that batch. These checks are not atomic
hardware transactions or protection from every other application's changes.

## Model and source matrix

| Family / capability | Selected boundary |
| --- | --- |
| Exact SDK2.57,Windows-x64 | Checked runtime version before Init,pack8 struct sizes/offsets and exact SDK allocator size. Vendor runtime and USB-driver acceptance remain pending. |
| Other SDK versions,32-bit or other platforms | Not accepted by this native route;requires its own ABI/platform audit. |
| Older devices without extended pins | Basic NONE and conditionally native CLASSIC only. Nonbasic modes require `hasAuxSyncPins` and native preflight/firmware acceptance. |
| AM6500 versus AM6800/AM6817 AUX/ZERO | Header distinguishes bidirectional AUX from input-only ZERO. Sampled native values are preserved;no universal output capability is claimed. |
| Hardware versus SDK timestamp | Capability flag determines provenance;exact UInt64 values retained in both cases. The presence of a timestamp does not prove a hardware clock or UTC. |
| Different channel counts/layouts |1–32 active channels per device;explicit host mappings. No assumed six-channel plate order,force unit or computed-channel setup. |
| Commercial plate,treadmill,handrail or other assemblies | Product names alone do not establish electrical/native compatibility,correct coordinates,calibration or supported controls. Each actual identity/firmware/configuration needs acceptance. |
| Internal generators,subset masks,computed/aggregate/blended/unified modes | Remaining explicit contracts;no guessed field mapping or automatic configuration. |

The pinned July2026 archive,header and manual SHA256 values are retained in the
final JSON. Current manufacturer download/developer pages establish SDK/product
context. The header's4-byte frame-header comment conflicts with the aligned
manual layout;the adapter requires the allocator's exact8+168×device-count
size. Device-filter bit descriptions and mode4 clock-field descriptions have
separate ambiguities. Those are documented rather than implemented by guessing.

## Resources,threading and lifetime

| Bound / policy | Value |
| --- | --- |
| Devices / channels | At most32 devices,32 channels per device. |
| Read batch | Default64 frames;1–256. Maximum raw batch1,378,304 bytes. |
| SDK buffer capacity | Default1024 frames;128–8192. At the largest layout,44,105,728 bytes of frame storage before vendor/internal overhead. |
| Pipe response |4MiB canonical-wire cap;one pending request. Python input message cap64KiB and queue depth1. |
| Request / discovery | Default90s/75s;maximum125s/120s,discovery strictly below request timeout. |
| Graceful-close/kill budget | Default2s;1–30000ms. Actual OS exit can take longer. |
| Idle lease | Default10s;1–60s. No keepalive or background waveform drain is added. |

The app event loop never calls the DLL. One Python native-call owner and one
bounded command-reader thread serve the connection;vendor SDK threads remain
vendor-owned. There is no per-sample worker/process,unbounded history or second
sample queue. Common projections retain native channel-array references. Node
and wire boundaries still perform owned copies/serialization;this is not a
claim of zero-copy end-to-end acquisition.

The raw size figures are structural bounds,not total process-RAM guarantees.
Decoded arrays,wire buffers,SDK allocations and values retained by the caller
add memory. A slow consumer can overflow the native buffer;native errors remain
visible instead of silently clearing or replaying data.

Explicit disconnect and server cleanup now register the **same actual-exit
owner**. Close waits for actual process exit and serial-lease release,including
after forced termination. The shared pipe keeps automatic cleanup for other
adapters. The SDK stop/free/close receipt and `forced` state remain separate
from a physical pin-state guarantee. Failure paths attempt native cleanup before
reporting a receipt;forced termination cannot certify that cleanup succeeded.

## Server contract and practical limit

The host fixes source identity,entire serial set,backend paths,mapping,modes and
filters. Client startup cannot replace those choices. The existing authenticated
HTTP/socket server carries common handles and exact native data through one
canonical wire format. Native methods are not automatically remote commands.
The actual-browser proof rejects an ungranted `zeroNow` command while authorized
profile/force/events continue to work.

The current generic server gives its acquisition worker3s for cleanup and the
outer demo host5s. Use native close budgets at most2s in that server configuration.
A forced worker termination or longer/hung teardown can leave cleanup
unconfirmed;the server quarantines identifiers but does not prove native child
or physical device shutdown. Aligning configurable server/native budgets and
independent child supervision remains an explicit follow-up. The direct native
close promise has a stronger actual-exit contract than forcibly terminating its
hosting worker. No universal shutdown-latency guarantee is claimed.

## Validation

- **42 focused Bertec tests:**14 core and28 Node,including6 new final-audit tests.
  They cover required metadata,4096 structural common batches,shared native
  array references,zero idle pulls,iterator return,registry cleanup during setup,
  read overlap,abort,forced exit,failed-launch ownership and immediate reopen.
- **5 shared process regressions** retain default cleanup/receive-buffer behavior.
- Actual browser module workers check independent2-device/3-frame native vectors
  and browser → authenticated HTTP → acquisition worker → synthetic ctypes owner.
  All38 fixture channels,UInt64 counters,NaN payload,negative zero,infinity,pin
  status and host-fixed control/filter readbacks survive. Server cleanup is
  acknowledged;an ungranted native command is blocked.
- Strict core/Node consumer types and isolated offline core+Node packages exercise
  public imports,native results and cleanup without optional backends or links
  to the workspace.

The4096-batch test is structural demand/reference validation,not a full-size
throughput or peak-memory benchmark. Synthetic C-ABI functions run the original
ctypes bridge without loading a vendor DLL. No physical plate,signal wiring,
current firmware,USB-driver,synchronized timing or sustained vendor-runtime
acceptance is claimed.

## Named follow-ups

1. Internal generator modes2/4,arbitrary pin/frequency output and subset identity.
2. Layout/processing controls:computed channels,subject/covering parameters,
   aggregate/unified/blended modes,resampling and explicit timestamp changes.
3. Calibration and vendor log workflows with explicit host file/global policy.
4. Server/native cleanup-budget alignment and independent child supervision.
5. Priority1:last physical/model/firmware/platform/permission/wiring/timing and
   sustained acceptance.

Primary sources: [Bertec downloads](https://www.bertec.com/downloads),
[developer context](https://www.bertec.com/developers),
[July2026 SDK archive](https://downloads.bertec.com/SDK/Bertec_Device_SDK_July_2026.zip).
No vendor header,manual,binary,driver or recording is redistributed.
