# Bertec force plates SDK2.57

<!-- generated overview -->

[All drivers](../README.md) / [Gaze and motion](../README.md#gaze-and-motion) · [Detailed guide](../../../docs/motion/BERTEC-AUDIT.md) · [API reference and types](#api-reference-and-types)

**Read force and torque from a platform.** Use the supported Bertec SDK on the host or provide its samples through your app.

**External resources** · [Bertec downloads](https://www.bertec.com/downloads)

<details>
<summary>Supported formats and testing limits</summary>

SDK2.57 supplied/native host → force/torque/common/server

Selected ABI, controls and cleanup baseline checked. SDK/device/platform acceptance pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

| Choose an example | Connection and package | What it shows |
| --- | --- | --- |
| [Your selected channels](#setup) | App-supplied data · Core | Read, subscribe, save messages |
| [Your selected channels](#option-1) | Host session · Node | Read, subscribe, save messages |

The first example is open below. For a different one, follow its link and expand the heading.

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [See which readings you enabled](#connect-and-read-once). Check the console for the result.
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

### Choose a reading · App-supplied data · `bertecSourceDevice`

#### Setup

[Find the connection settings and examples](../../../docs/motion/BERTEC-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `BertecMapping`. |
| `input` | The data or connection your app gives the driver. Include `source`, `serialNumbers`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bertecSourceDevice } from 'health-codec/local/bertec';

export async function runSensor({ mapping, input, metric, request }) {
  const sensor = bertecSourceDevice(mapping, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select plates by serial number. Keep each plate’s force and torque axes together with its sample rate and unit.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `read`, `metadata`, `command`, `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `bertecSourceDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

## Other ways to connect or read

<a name="option-1"></a>

<details>
<summary>Your selected channels · Host session · Node · bertecDevice</summary>

### Choose a reading · Host session · `bertecDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the compatible Bertec library.

[Find the connection settings and examples](../../../docs/motion/BERTEC-AUDIT.md).

| Pass in | Where it comes from |
| --- | --- |
| `mapping` | Match the channel names in your source to the readings you want. `BertecMapping`. |
| `input` | The data or connection your app gives the driver. Include `profile`, `source`, `libraryPath`, `serialNumbers`, `pythonExecutable`. |
| `metric` | Leave this out on the first run to list readings. Then pass one name from that list. |
| `request` | The options for this reading. Pass undefined if this reading takes no options. |

For `source`, use the person’s ID (`targetUserId`), the selected device ID (`deviceId`), a fresh `connectionId` from `crypto.randomUUID()` and the connection type (`transport`).

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ mapping, input })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { bertecDevice } from 'health-codec-node/bertec';

export async function runSensor({ mapping, input, metric, request }) {
  const sensor = bertecDevice(mapping, input);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    if (metric === undefined) {
      console.log(device.capabilities());
      return;
    }

    // Start task
    if (!device.capabilities().read.includes(metric)) {
      throw new Error('Choose a metric registered for this device');
    }

    const result = await device.read(metric, request);

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the names your setup enabled. This first call closes after listing the names.

Pick a name from `read` for one reading or from `stream` for the subscription example. Set `metric` to that name. Set `request` to the options for that reading, or `undefined` if it takes none. Run `await runSensor({ mapping, input, metric, request })`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

Your setup chooses the readings. Print `device.capabilities()` to see the available names. Choose a name from `read` for one value or `stream` for updates.

Select plates by serial number. Keep each plate’s force and torque axes together with its sample rate and unit.

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close`, `stats`, `read`, `metadata`, `command` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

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

[API reference and types for `bertecDevice`](#api-2)

</details>

<!-- end overview -->

Canonical folder for expected types,native memory codec and common source handles. See [guide](../../../docs/motion/BERTEC.md) and [integration.json](integration.json).

[../../../BERTEC-AUDIT.md](../../../docs/motion/BERTEC-AUDIT.md) records the final selected
baseline3/3,model/source/resource/server boundaries and remaining contracts.

Public core:`health-codec/local/bertec`. Optional native:`health-codec-node/bertec`. `types.ts` owns expected I/O,`codec.ts` the exact2.57 pack8 structures,`device.ts` common force/torque/activity/events/profile. Native loading and lifetime stay in the optional Node/Python folder. No vendor files are included.

<!-- generated driver guide -->

## Bertec final selected control audit

Reviewed 2026-11-01. **Selected baseline 3/3 complete; overall partial/gated.**
The checked SDK2.57 Windows-x64 codec/native/common route now includes explicit
startup synchronization/gating, optional native averaging/lowpass policies and
readonly diagnostics. Priority 8 advances to AMTI. Physical acceptance remains
priority 1, last.

[Baseline workflow and full native fields](../../../docs/motion/BERTEC.md) ·
[Control I/O and mode table](../../../docs/motion/BERTEC-CONTROLS.md) ·
[Final machine-readable evidence](../../../evidence/audits/bertec-final-audit.json) ·
[Historical step 2/3 evidence](../../../evidence/audits/bertec-controls-audit.json).

## Implemented contract

`health-codec/local/bertec` owns the exact2.57 pack8 decoder, expected native
types and common force/torque/activity/events/profile factory.
`health-codec-node/bertec` adds one optional isolated Python/ctypes owner.
No DLL, driver, Python installation or other native backend is downloaded or
required by an unrelated import. Registration validates host choices without I/O.

The entire discovered serial set must equal the host selection. Native device
order and channel descriptors are checked during acquisition. Force/torque
bindings require explicit serial, channel, unit and optional axis. Neither plate
geometry nor channel names establish calibration or a universal unit order.
The native `.api.connection()` remains available with concrete result hints;
there is one implementation and no alternative native alias.

All active native channels, Float32 values and finite flags, raw defined memory,
UInt64 timestamps/event/frame counters and sampled AUX/SYNC words are retained.
Undefined native memory, padding and unused slots are deliberately zeroed at the
native boundary and labeled `defined-fields-zero-padding`. The pure codec keeps
the bytes supplied by the host. NaN payloads remain available in raw bytes;
negative zero, nonfinites and counters above the safe-number limit remain visible.
No UTC epoch, loss count, cross-device alignment or delivery frequency is inferred.

Nine checked SYNC modes and five AUX modes are host-selected at startup.
NONE/NONE remains default; CLASSIC can explicitly drive the native reference
clock. Native preflight and exact meaningful readback are required. Startup
filter windows are bounded 1–4096, with native disabling values preserved.
External-clock/filter conflicts reject before native access. Live mutation and
internal generator modes2/4 remain separately scoped.

The final metadata check requires every promised setting, proper native integer
ranges and finite control frequency. It does not reinterpret sample floats.
The native owner checks control/settings around each requested batch and closes
on observed drift before exposing that batch. These checks are not atomic
hardware transactions or protection from every other application's changes.

## Model and source matrix

| Family / capability | Selected boundary |
| --- | --- |
| Exact SDK2.57, Windows-x64 | Checked runtime version before Init, pack8 struct sizes/offsets and exact SDK allocator size. Vendor runtime and USB-driver acceptance remain pending. |
| Other SDK versions, 32-bit or other platforms | Not accepted by this native route; requires its own ABI/platform audit. |
| Older devices without extended pins | Basic NONE and conditionally native CLASSIC only. Nonbasic modes require `hasAuxSyncPins` and native preflight/firmware acceptance. |
| AM6500 versus AM6800/AM6817 AUX/ZERO | Header distinguishes bidirectional AUX from input-only ZERO. Sampled native values are preserved; no universal output capability is claimed. |
| Hardware versus SDK timestamp | Capability flag determines provenance; exact UInt64 values retained in both cases. The presence of a timestamp does not prove a hardware clock or UTC. |
| Different channel counts/layouts | 1–32 active channels per device; explicit host mappings. No assumed six-channel plate order, force unit or computed-channel setup. |
| Commercial plate, treadmill, handrail or other assemblies | Product names alone do not establish electrical/native compatibility, correct coordinates, calibration or supported controls. Each actual identity/firmware/configuration needs acceptance. |
| Internal generators, subset masks, computed/aggregate/blended/unified modes | Remaining explicit contracts; no guessed field mapping or automatic configuration. |

The pinned July 2026 archive, header and manual SHA256 values are retained in the
final JSON. Current manufacturer download/developer pages establish SDK/product
context. The header's4-byte frame-header comment conflicts with the aligned
manual layout; the adapter requires the allocator's exact8+168×device-count
size. Device-filter bit descriptions and mode 4 clock-field descriptions have
separate ambiguities. Those are documented rather than implemented by guessing.

## Resources,threading and lifetime

| Bound / policy | Value |
| --- | --- |
| Devices / channels | At most 32 devices, 32 channels per device. |
| Read batch | Default 64 frames; 1–256. Maximum raw batch1,378,304 bytes. |
| SDK buffer capacity | Default 1024 frames; 128–8192. At the largest layout, 44,105,728 bytes of frame storage before vendor/internal overhead. |
| Pipe response | 4 MiB canonical-wire cap; one pending request. Python input message cap64 KiB and queue depth 1. |
| Request / discovery | Default 90s/75s; maximum 125s/120s, discovery strictly below request timeout. |
| Graceful-close/kill budget | Default 2s; 1–30000 ms. Actual OS exit can take longer. |
| Idle lease | Default 10s; 1–60s. No keepalive or background waveform drain is added. |

The app event loop never calls the DLL. One Python native-call owner and one
bounded command-reader thread serve the connection; vendor SDK threads remain
vendor-owned. There is no per-sample worker/process, unbounded history or second
sample queue. Common projections retain native channel-array references. Node
and wire boundaries still perform owned copies/serialization; this is not a
claim of zero-copy end-to-end acquisition.

The raw size figures are structural bounds, not total process-RAM guarantees.
Decoded arrays, wire buffers, SDK allocations and values retained by the caller
add memory. A slow consumer can overflow the native buffer; native errors remain
visible instead of silently clearing or replaying data.

Explicit disconnect and server cleanup now register the **same actual-exit
owner**. Close waits for actual process exit and serial-lease release, including
after forced termination. The shared pipe keeps automatic cleanup for other
adapters. The SDK stop/free/close receipt and `forced` state remain separate
from a physical pin-state guarantee. Failure paths attempt native cleanup before
reporting a receipt; forced termination cannot certify that cleanup succeeded.

## Server contract and practical limit

The host fixes source identity, entire serial set, backend paths, mapping, modes and
filters. Client startup cannot replace those choices. The existing authenticated
HTTP/socket server carries common handles and exact native data through one
canonical wire format. Native methods are not automatically remote commands.
The actual-browser proof rejects an ungranted `zeroNow` command while authorized
profile/force/events continue to work.

The current generic server gives its acquisition worker3s for cleanup and the
outer demo host5s. Use native close budgets at most 2s in that server configuration.
A forced worker termination or longer/hung teardown can leave cleanup
unconfirmed; the server quarantines identifiers but does not prove native child
or physical device shutdown. Aligning configurable server/native budgets and
independent child supervision remains an explicit follow-up. The direct native
close promise has a stronger actual-exit contract than forcibly terminating its
hosting worker. No universal shutdown-latency guarantee is claimed.

## Validation

- **42 focused Bertec tests:**14 core and 28 Node, including 6 new final-audit tests.
  They cover required metadata, 4096 structural common batches, shared native
  array references, zero idle pulls, iterator return, registry cleanup during setup,
  read overlap, abort, forced exit, failed-launch ownership and immediate reopen.
- **5 shared process regressions** retain default cleanup/receive-buffer behavior.
- Actual browser module workers check independent2-device/3-frame native vectors
  and browser → authenticated HTTP → acquisition worker → synthetic ctypes owner.
  All 38 fixture channels, UInt64 counters, NaN payload, negative zero, infinity, pin
  status and host-fixed control/filter readbacks survive. Server cleanup is
  acknowledged; an ungranted native command is blocked.
- Strict core/Node consumer types and isolated offline core+Node packages exercise
  public imports, native results and cleanup without optional backends or links
  to the workspace.

The 4096-batch test is structural demand/reference validation, not a full-size
throughput or peak-memory benchmark. Synthetic C-ABI functions run the original
ctypes bridge without loading a vendor DLL. No physical plate, signal wiring,
current firmware, USB-driver, synchronized timing or sustained vendor-runtime
acceptance is claimed.

## Named follow-ups

1. Internal generator modes2/4, arbitrary pin/frequency output and subset identity.
2. Layout/processing controls:computed channels, subject/covering parameters,
   aggregate/unified/blended modes, resampling and explicit timestamp changes.
3. Calibration and vendor log workflows with explicit host file/global policy.
4. Server/native cleanup-budget alignment and independent child supervision.
5. Priority 1:last physical/model/firmware/platform/permission/wiring/timing and
   sustained acceptance.

Primary sources: [Bertec downloads](https://www.bertec.com/downloads),
[developer context](https://www.bertec.com/developers),
[July 2026 SDK archive](https://downloads.bertec.com/SDK/Bertec_Device_SDK_July_2026.zip).
No vendor header, manual, binary, driver or recording is redistributed.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Your selected channels · App-supplied data · Core · bertecSourceDevice

`health-codec/local/bertec` · [Type declarations](../../../dist/local/bertec.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `bertecSourceDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `read`, `metadata`, `command`, `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof bertecSourceDevice>[0];
  input: Parameters<typeof bertecSourceDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof bertecSourceDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

<a name="api-2"></a>

<details>
<summary>Your selected channels · Host session · Node · bertecDevice</summary>

`health-codec-node/bertec` · [Type declarations](../../../../health-codec-node/src/bertec.d.ts) · [Setup example](#option-1)

| Call | What you get |
| --- | --- |
| `bertecDevice(mapping, input)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.read(metric, request)` | Check `result.data[metric]` against your channel settings. Its type depends on the selected name. |
| `device.subscribe(metric, callback, request)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream(metric, request)` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `close`, `stats`, `read`, `metadata`, `command` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  mapping: Parameters<typeof bertecDevice>[0];
  input: Parameters<typeof bertecDevice>[1];
  metric?: import('health-codec/api').HealthMetric;
  request?: unknown;
};
~~~

The typed function starts with `export async function runSensor({ mapping, input, metric, request }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. Validate the selected data before using it.

~~~ts
type DriverArgs = Parameters<typeof bertecDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type SelectedData = typeof result.data;
type Original = typeof result.raw;
type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

</details>

[Back to Gaze and motion](../README.md#gaze-and-motion) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
