# HaptX research ROS2 codec, common device and optional remote host

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/HAPTX.md) · [API reference and types](#api-reference-and-types)

**Read glove motion and events from a research setup.** Supply the supported ROS 2 messages or use a host configured with the required message definitions.

**External resources** · [ROS interfaces](https://github.com/NU-Haptics-Lab/haptx_interfaces/tree/7b75c2d4a8bb7d4b0161f771124d390bf11e2731)

<details>
<summary>Supported formats and testing limits</summary>

Selected public research ROS2 messages and optional process/server

Synthetic ROS clients and worker/server checks. Real ROS/driver/glove pending. Proprietary SDK/pneumatic output gated.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read events once](#connect-and-read-once). Check the console for the result.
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

For the Node ROS 2 host install rclnodejs@2.2.0, source ROS 2 and generate the matching haptx_interfaces.

### Events · App-supplied data · `haptxRosDevice`

#### Setup

[Find the connection settings and examples](../../../docs/haptics/HAPTX.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `host`, `sourceId`, `bindings`. |

#### Connect and read once

Copy the whole block into your app’s JavaScript module. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { haptxRosDevice } from 'health-codec/local/haptx';

export async function runSensor({ options }) {
  const sensor = haptxRosDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor');

    // Start task
    const result = await device.getEvents();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `events`. Look for `subscriptionId`, `bindingId`, `topic`. The connection closes after the read.

To try activity, change `device.getEvents()` to `device.getActivity()` in the task. Look under `result.data.activity`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Events | `device.getEvents()` | `'events'` | `result.data.events` | `subscriptionId`, `bindingId`, `topic`, `publisherId`, `messageType` |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `subscriptionId`, `bindingId`, `topic`, `publisherId`, `messageType` |
| Profile or device status | `device.getProfile()` | — | `result.data.profile` | See format below |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `close` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('events', (data) => {
  console.log(data?.subscriptionId, data?.bindingId);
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

[API reference and types for `haptxRosDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

[Coverage,ROS records,setup,remote host and remaining access gates](../../../docs/haptics/HAPTX.md).

integration.json owns codec/native route and common-handle pointers. ros/types.ts,ros/schema.ts and ros/reader.ts own the pinned research ROS2 boundary;ros/device.ts and ros/device-types.ts own the canonical haptxRosDevice passive common handle. health-codec/local/haptx imports no ROS,SDK,process,network or output backend.

The selected public research ROS software baseline is complete,stages1–4/4. Optional health-codec-node/haptx owns rclnodejs2.2.0 in a child process;health-codec-node/haptx/server separately selects the host-pinned remote registry. All Node implementation/types/process/server files live in health-codec-node/src/integrations/haptx;root Node entries are canonical facades. Exact source/schema/runtime references live in source.json,and final evidence in haptx-audit.json.

All six research messages retain source fields/clocks;this does not establish a G1/DK2 driver mapping or proprietary SDK compatibility. Actual ROS/RMW/generated messages,driver/model/firmware and physical acceptance remain priority1,last. Vendor SDK ABI/model/pneumatic output/stop contracts stay documentation-gated. No command route or SDK installation is inferred from a research ROS message.

<!-- generated driver guide -->

## HaptX coverage and ROS2 contracts

Priority 10, HaptX's selected public research ROS software baseline is complete, stages1–4/4. `health-codec/local/haptx` supplies the research ROS2 record codec and `haptxRosDevice`; the separately selected `health-codec-node/haptx` supplies a passive rclnodejs host in an owned child process. `health-codec-node/haptx/server` adds a host-pinned remote registry with typed browser/HTTP access. This is a research-message route, not a G1/DK2 driver or proprietary SDK compatibility claim. Actual ROS/RMW/generated-interface/glove acceptance remains priority 1, last; vendor SDK access stays documentation-gated. Wearable selected software routes are 5/9; Actronika Skinetic is next.

## Use the codec

```ts
import { decodeHaptxRosRecord, haptxRosTopic } from 'health-codec/local/haptx';

// message comes from your explicitly configured ROS2 subscriber or saved DTO.
const frame = decodeHaptxRosRecord('HaptxState', message);
const thumb = frame.data.th; // Typed TransformStamped,including its own header.
const originalFields = frame.raw.value;
const topic = haptxRosTopic('rh', 'brake_state'); // Names a topic;does not publish.
```

The decoder takes a JavaScript DTO, not JSON text, CDR bytes, ROS1 messages or proprietary SDK memory. A source adapter must perform the actual ROS deserialization. Imports and factory construction start no SDK, ROS runtime, rosbridge client, WebSocket library, Python, Node process, driver, network connection or timer. Only common `start` invokes the supplied host. Browser and Node/module-worker consumers use the same entry. `haptxRosSchema` exposes the small frozen field tree; all concrete expected I/O types and source notes are exported beside it. Bundlers can remove the common acquisition runtime from a codec-only consumer.

One bounded snapshot owns the full input tree. `data` is its checked typed view and `raw.value` is the same tree, including unknown fields. Native typed arrays retain their type and selected view bytes; they are copied before return. Plain records/arrays are frozen; typed arrays remain mutable owned views. This avoids repeated copies of finger transforms or tactor sequences. No fields, source clocks, axes, units or IEEE float64 values are normalized or clamped. Raw bytes from a transport belong to that transport's separate source record.

## Exact published data

The research package is pinned to [commit7b75c2d4a8bb7d4b0161f771124d390bf11e2731](https://github.com/NU-Haptics-Lab/haptx_interfaces/tree/7b75c2d4a8bb7d4b0161f771124d390bf11e2731). Its six `.msg` files, one `.srv`, and six standard ROS dependencies produce14 record shapes and 38 fields. [source.json](source.json) records source paths, Git blob IDs, reference-text hashes and the standard ROS commits. Builds/checks do not download these sources.

| Record | Expected native fields and limits |
| --- | --- |
| `HaptxState` | `th`, `ff`, `mf`, `rf`, `lf`:five independent `TransformStamped` records. No joint-angle field. |
| `BiotacNormalized` | `side`:source string; `values`:exactly five float64 values; `header`. External BioTac meaning/order/units are unspecified. |
| `FingerBrakeState` | `name`:string array; parallel boolean `activated`; required `header`. Requested/observed brake-state message, not measured force. |
| `TactorState` | int32 `tactor_id` array; parallel float64 `inflation`; required `header`. IDs are not dense indices or a model inventory. |
| `TactorGroupState` | string `tactor_group` array; parallel float64 `inflation`. This schema has no header. |
| `FullHandState` | Required nested `brakes`, `tactors`, `tactor_groups`. Unused components use empty arrays. |
| `SetProfileRequest` | float64 `length`, `breadth`. Units, ranges and service endpoint are not established by the definition. |
| `SetProfileResponse` | string `message`. No success flag or physical acknowledgment is supplied. |
| `Time` | signed int32 `sec`; `nanosec`0..999999999. Negative ROS times are valid; no Unix/UTC mapping is assumed. |
| `Header` | `stamp`, `frame_id`; there is no ROS1 `seq` field in this contract. |
| `Vector3`, `Quaternion` | Native float64 components; quaternion order is x, y, z, w. No normalization. |
| `Transform`, `TransformStamped` | Translation/rotation plus source parent/child frame IDs and timestamp. Parent-to-child semantics follow the pinned ROS definition. |

The actual `.msg` declarations take precedence over shortened README examples:brake/tactor messages require headers, and `FullHandState` contains all three nested messages. The pinned change removed `joint_angles`; an unknown extension with that name can remain in raw metadata, but is not promised by the expected type. Finger timestamps are not combined or resampled into a fabricated common clock. The BioTac record is a separate research schema, not evidence that HaptX gloves contain BioTac sensors.

Parallel ID/name/value arrays must match in length. Duplicate IDs/names reject because their indexed pairing is ambiguous. Unknown source enum/name strings remain representable; the codec does not turn them into recognized physical capabilities. int32 tactor storage may be a plain number array or `Int32Array`; float64 sequences may be plain arrays or `Float64Array`. A fixed five-value BioTac sequence remains fixed-length at validation. No float32 or numeric boolean coercion is performed.

The [research README](https://github.com/NU-Haptics-Lab/haptx_interfaces/blob/7b75c2d4a8bb7d4b0161f771124d390bf11e2731/README.md) defines eight control topic conventions:each of `brake_state`, `tactor_state`, `tactor_group_state`, `hand_state` under `/haptx/rh/` or `/haptx/lh/`. Only these conventions are provided. Sensor and profile-service endpoints must come from the installed driver's actual configuration. Its inflation values describe normalized requests, and group requests override conflicting individual tactor requests. Decoding preserves those fields without applying driver behavior or dispatching a command.

## Bounds and failures

`HaptxRosDecodeOptions` sets `maxBytes` (default 1 MiB, max 16 MiB), `maxValues` (default 65536, max 1000000), `maxDepth` (default 32, max 64) and `maxArrayLength` (default 4096, max 65536). These are software accounting limits, not hardware channel counts or a total heap measurement. They cover unknown metadata as well as known fields. Shared memory, cycles, getter fields, symbol keys, unsafe prototype keys, sparse/custom arrays and class-backed data reject. Diagnostic errors contain only `input`, `format` or `capacity`, never a native exception or patient payload.

## Host setup and remaining routes

HaptX's [G1 Rev1.4 feature sheet](https://docs.haptx.com/docs/files/HaptX_Glove_G1_Spec_Sheet_Rev_1.4_Features.pdf) advertises C++/ROS/engine routes and directs developers to HaptX Support for low-level pneumatic guidance. The public [SDK feature description](https://haptx.com/tech/) does not establish native method signatures, layouts, units or stop semantics. The SDK documentation entry returned403 during this audit, and the vendor support SDK reference was not accessible. Those are documentation-access observations, not proof that an SDK cannot be obtained through an authorized account.

Before a native binding or actuator publisher can be implemented, we need the authorized SDK/header/version/license contract, actual G1/DK2 compatibility, driver/topic/service inventory, coordinate/time conventions, finite output limits, zero/stop acknowledgment and source-loss behavior. A ROS publish result alone does not confirm device application. JavaScript timers cannot supply native pneumatic stop ownership when a browser/process/network disappears. No generic output function is exposed at this stage.

The research package's `package.xml` leaves its license declaration as TODO. This implementation supplies independent functional types/validation; it redistributes no third-party package implementation, original comments, images or vendor SDK. The standard ROS layouts are independently typed from pinned source definitions. See [NOTICE](NOTICE).

1. ✅ Public ROS contract audit and pure typed codec.
2. ✅ Passive common acquisition host with source/topic/frame identity and awaited callbacks.
3. ✅ Optional passive rclnodejs transport in an isolated process; native output still needs actual driver/SDK contracts.
4. ✅ Final source/ownership/server/package review, typed remote registry, actual browser/HTTP workers and isolated package proof using synthetic ROS API clients.

The public research ROS route is counted as a completed selected software baseline. The proprietary SDK branch remains separately gated. Native ROS/runtime, driver/model and physical acceptance stay priority 1, last.

## Passive common handle

```ts
import { haptxRosDevice } from 'health-codec/local/haptx';
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { createHaptxRosHost } from 'health-codec-node/haptx'; // Optional Node route;browser hosts stay injectable.
const host = createHaptxRosHost();

const api = createHealthApi({
  glove: haptxRosDevice({
    host,
    sourceId: 'operator-bridge',
    bindings: [
      {
        id: 'right-pose',
        type: 'HaptxState',
        topic: '/your/pose_topic',
        publisherId: 'gid:<actual-48-lowercase-hex-digits>',
        frames: 'preserve',
      },
    ],
  }),
});

const glove = await api.start('glove');
await consumeHealthStream(glove.stream('activity'), async (reading) => {
  if (reading.status === 'ok') await save(reading.data.activity);
  return false; // One reading for this example;omit to keep consuming.
});
await api.close();
const cleanup = glove.api.lastCloseResult; // Inspect cleanup?.forced.
```

These source/topic/publisher values are placeholders. Configure the installed driver's actual resolved topics and publisher identities. `frames:'preserve'` deliberately retains all five original parent/child frames; it does not assert common coordinates. Alternatively, pin every `th`, `ff`, `mf`, `rf`, `lf` pair as `{ parent, child }`. Empty frame strings can be explicitly pinned when that is what the source emits; no coordinate meaning is invented.

| Handle | Behavior |
| --- | --- |
| `start()` / `setup()` | Open only the fixed subscription set and verify the returned descriptor. An optional `{ signal }` cancels startup; it cannot retarget setup. |
| `getProfile()` | Cached source/subscription ID and actual bound descriptors; no ROS discovery or polling. |
| `getEvents()` / `stream('events')` | Every selected message family, with full source envelope and typed native `message`. Includes command-topic observations without publishing anything. |
| `getActivity()` / `stream('activity')` | Only `HaptxState` pose observations. Retains binding/publisher/topic identity beside `message.th` through `message.lf`; raw is the same owned source envelope. |
| `.api.native` | Exact original host API tree and editor hints. Common methods call only host open/unsubscribe, never its publishers or services. |
| `.api.connection()` | The actual typed native connection, including any extra driver methods. Native calls remain host-owned; disconnect the common handle after manually closing it. |
| `.api.stats()` | Bounded queue/credit counters, validated callback count, last sequence and host receipt clock. No patient payload logging. |
| `.api.lastCloseResult` | Checked reported receipt or explicit unconfirmed cleanup, with a top-level `forced` flag. |
| `.api.lastFailure` | Sanitized source/identity/schema/lifecycle code, not native exception text. |

A literal binding list containing `HaptxState` produces concrete pose getter/stream hints. A literal BioTac/control-only list does not promise a pose getter. A dynamic binding array has an optional pose getter on the definition; the common handle still returns the usual `unsupported` result if absent. Event payloads narrow by `messageType`. Host-specific observation and descriptor types also flow into getters:the optional Node host adds typed `reading.raw.ros` / `reading.data.activity.ros` middleware metadata and `getProfile().data.profile.publishers`. The independently selected remote registry retains these data hints and omits native `.api`.

Only one consumer reads a subscription at a time. Activity consumes selected pose observations and counts other selected messages as ignored; it is not a second historical buffer. Use the events stream and filter in an awaited application callback to capture every selected record. The bridge does not persist, fan out or resample data automatically.

## Supplying a host

`HaptxRosHost<Connection,Api>` is an explicit application contract, not a declaration of vendor SDK functions. It exposes the original `api` and `open(request,callbacks,lifetimeSignal)`. `api` must be an own data property; `open` can be an own or prototype method, but accessors are rejected without execution during factory inspection. The captured open method keeps its native receiver. An open request contains `sourceId` and a frozen1..32 binding list. Each binding has an ID, a resolved absolute topic, a published research message type, and the exact actual publisher ID. Pose bindings additionally specify the frame policy. Topics must be distinct and use the documented ASCII resolved-name subset, up to 256 characters. IDs are labels, not patient authorization or cryptographic proof. The host must derive publisher identity from its actual source rather than trust a forwarded topic label. Credentials belong inside the host; descriptors, callbacks and cleanup receipts must omit them.

Open returns a typed native connection with `descriptor`, a `closed` state and idempotent `close()`. The descriptor must match the source and entire subscription set; its nonempty `subscriptionId` identifies this specific acquisition lifetime. Native methods/extra fields on the connection remain accessible through `.api.connection()`. A source fault/disconnect must call `callbacks.fail()` and honor the lifetime signal; changing a native `closed` flag alone cannot wake a waiting consumer.

Every `callbacks.push(record)` supplies an already decoded `HaptxRosObservation`:

```ts
const example = {
  sourceId,
  subscriptionId,
  bindingId,
  topic,
  publisherId,
  messageType: 'haptx_interfaces/msg/HaptxState',
  sequence, // Strictly increasing safe integer across all selected topics.
  receivedMonotonicNs, // Nondecreasing host bigint receipt clock,0..uint64max.
  message, // Original decoded ROS2 message;unknown fields stay intact.
};
```

The host receipt clock is separate from each native ROS header. Negative/jumping ROS time remains valid. There is no timestamp join, zero-padding, coordinate conversion or hidden getter polling. Source/subscription/binding/topic/publisher/type/frame drift and source sequence/receipt-clock regression reject before delivery and initiate unsubscribe. One bounded snapshot owns the whole envelope; payload validation reuses it without a second copy.

Await `push()` in credit-capable producers. An unpausable native callback must observe rejection (`void push(record).catch(callbacks.fail)`) and stop/unsubscribe on failure. Do not wait for initial delivery credit before resolving `open()`; a bounded initial record may queue during setup, but common consumption begins only after descriptor verification. Credits acknowledge release of a queue slot, including discarded slots during close; they do not certify application persistence or delivery. ROS middleware/driver loss before the callback remains native behavior and must be reported by that host.

`maxBufferedReadings` defaults 4, max 64; `maxBufferedBytes` defaults 1 MiB, max 64 MiB. The held consumer record counts toward both limits. Overflow closes rather than silently dropping/coalescing callbacks. These queue limits are independent of the per-envelope `decode` bounds. Source operation/setup deadlines come from `createHealthApi`; there is no periodic idle timer. `closeTimeoutMs` defaults 5000, max 30000 and bounds only the wait for an unsubscribe receipt.

## Cleanup evidence

Native `close()` returns `{ sourceId, subscriptionId, subscriptionsClosed, forced }`. A clean result must match this lifetime, report `subscriptionsClosed:true` and `forced:false`. Full unknown receipt fields are preserved. Missing, malformed, rejected or timed-out cleanup remains `status:'unconfirmed',forced:true`; a genuine forced receipt stays reported and forced. Common `close()` may finish before native cleanup is confirmed:inspect `.api.lastCloseResult.forced` instead of inferring success from a resolved promise.

The same host object cannot be opened concurrently or reused after unconfirmed/forced cleanup. A checked clean receipt releases its in-process ownership marker. A delayed native close/open is observed and cleaned; an actual later clean receipt can release ownership, while elapsed time or constructing another common definition cannot. An open rejection may carry an own-data `closeResult` receipt from the host; without it, failed startup remains unconfirmed. Receipt getters and native exception text are not evaluated/forwarded as cleanup evidence.

This marker is local to the JavaScript module/host object. It is not an OS/distributed lock, an authorization service, a reset acknowledgment or evidence that a glove stopped acquiring/actuating. A fresh host object does not itself establish external recovery. The optional backend retains uncertain ownership, and the selected server retains domain quarantine across acquisition-worker replacement within that service. This route creates no actuator output, profile service call or vendor SDK initialization.

The focused core checks use a simulated ROS host and cover all six message families, conditional getter hints, source/frame/clock gates, awaited callback credit, overflow, late setup/read cancellation, concurrent host exclusion, and malformed/forced/late cleanup. Browser workers and offline installed Node/module workers exercise the same common workflow with only the core package. The separate Node backend checks use a synthetic rclnodejs API in actual child processes. No actual ROS runtime, driver, vendor SDK or physical device is executed by these checks.

## Optional ROS2 backend

Import `createHaptxRosHost` from `health-codec-node/haptx` only in the selected Node host. The core/browser package never imports it. The add-on declares `rclnodejs@2.2.0` as an optional peer; ordinary installs do not download it. `nodeBackendStatus('ros2')` from `health-codec-node/backends` checks presence without loading native code. There is no automatic package manager, ROS installation, driver startup or glove pairing.

On a ROS-capable host, source the installed ROS2 environment, build the pinned research `haptx_interfaces` package in your own workspace with `colcon build --packages-select haptx_interfaces`, then source that workspace's `install/setup.bash`. Respect that research repository's unresolved license declaration; health-codec does not redistribute it. With this environment active, explicitly install `rclnodejs@2.2.0` in the application that resolves the Node add-on. Its installation generates ROS interface bindings; after adding/changing ROS interfaces, run `npx generate-ros-messages` from that project. The native client needs its supported ROS distro, Node ABI, build tools and RMW dependencies. On this Windows development machine, use a supported sourced ROS host/WSL environment where appropriate; this implementation has not established native Windows ROS/device compatibility.

The backend contract is reviewed against [rclnodejs2.2.0, commit f83bb1fd](https://github.com/RobotWebTools/rclnodejs/tree/f83bb1fd3f66e53f469197802d9c3c13c090a409). In particular, [MessageInfo](https://github.com/RobotWebTools/rclnodejs/blob/f83bb1fd3f66e53f469197802d9c3c13c090a409/lib/message_info.js) supplies per-message GID/timestamps/sequences, and [graph conversion](https://github.com/RobotWebTools/rclnodejs/blob/f83bb1fd3f66e53f469197802d9c3c13c090a409/src/rcl_utilities.cpp) supplies `endpoint_gid` and `topic_type`. A trusted explicit absolute `runtimeModule` path or `file:` URL can select that installed client entry. Test doubles use this same option; there is no separate production protocol. `reviewedVersion` records the reviewed contract, not runtime version detection.

Inspect configured topics before choosing a publisher:

```ts
const host = createHaptxRosHost({
  domainId: 4,
  qos: { reliability: 'reliable', depth: 16 },
});
const inspection = await host.api.inspectTopics(['/your/pose_topic']);
if (inspection.cleanup.forced) throw Error('ROS inspection cleanup unconfirmed');
// Show inspection.topics to the operator/configurator;do not automatically choose the first publisher.
// Persist the chosen .topic,.messageType and .publisherId in trusted application configuration.
```

Inspection starts a short-lived isolated ROS node, subscribes to no sensor topics, returns every discovered endpoint for the explicit topic set, and closes its context/process. Each requested topic must discover at least one publisher before its deadline. Full native graph records remain under `.native`, including node names/namespaces, QoS, type hashes and endpoint byte arrays. No patient authorization or cryptographic origin is implied by those graph labels. On acquisition, every selected topic must have exactly one endpoint matching the configured type and GID. Extra/missing/changed publishers cause failure rather than automatic selection, reconnection or retargeting. A ROS2 GID is encoded as `gid:` plus 48 lowercase hexadecimal digits from 24 RMW bytes; `haptxRosPublisherId(bytes)` provides this one canonical representation. All-zero IDs reject.

`open()` creates one Node child process with its own ROS context. It inherits the sourced ROS environment and optional explicit `ROS_DOMAIN_ID`; application Node flags and global ROS CLI remapping are excluded. The owned node disables optional parameter/logger/type-description services and rosout. Standard internal ROS node/parameter/time infrastructure may still exist; no glove command, profile service or actuator publisher is created. The proprietary glove driver/publisher must already be running independently. The original native rclnodejs pointers remain inside that process:the host's typed `.api` exposes inspection, runtime configuration, stats and cleanup evidence. Use a deliberately injected host if your app needs other native client tools; no arbitrary code or publish proxy is exposed over IPC.

The two-argument subscription callback receives actual `MessageInfo`; missing or mismatched GIDs reject before delivery. `ros` metadata preserves signed bigint source/received timestamps, publication/reception sequence numbers and an owned24-byte `Uint8Array` GID. These remain separate from the original ROS headers and host `receivedMonotonicNs`. Positive native publication sequence numbers must be consecutive after the first observed sample; nonpositive values are retained as unavailable. This cannot prove loss-free sensor/DDS history before the first callback, when the RMW lacks sequence support, or after a source fails. No lost sample is padded or interpolated.

| Backend option | Default / bounds |
| --- | --- |
| `nodeName`, `namespace` | `health_codec_haptx`, `/health_codec`; explicit validated ROS names |
| `domainId` | Inherited unless explicit0..232; RMW/platform port constraints still apply |
| `qos` | KEEP_LAST depth 8 (1..1024), best-effort, volatile; reliable and transient-local explicitly selectable |
| `bindingQos` | Optional per-binding overrides (up to 32 IDs); omitted fields inherit `qos`, unselected IDs reject before open |
| `decode` | Canonical native-message decode bounds; also expand the common device's `decode` settings if needed |
| `maxPendingReadings` | 4, range1..64, including the outstanding IPC record |
| `maxPendingBytes` | 1 MiB, range1 KiB..8 MiB, total canonical-wire queue budget |
| `startupTimeoutMs` | 60s, max 300s; includes module loading, native initialization and discovery |
| `discoveryTimeoutMs` | 5s, max 60s; 100 ms checks only during startup discovery |
| `graphCheckIntervalMs` | 1000 ms, range100..60000; one graph pass for the selected topics |
| `closeTimeoutMs` | 5s, max 30s; wait for native receipt and actual process exit, then force termination |

ROS callbacks cannot await application consumption. The child snapshots/validates native callback data before returning, encodes the existing canonical health wire, and bounds queued bytes/count. Only one record crosses IPC at a time; the parent returns credit after the common callback's promise releases. Native/DDS history is separate from this bounded application queue. Overflow is terminal and visible; there is no hidden dropping, coalescing, polling of sensor getters or busy spin in application JavaScript. ROS runs its native executor in the child; graph monitoring uses one bounded interval and stops on close. DDS graph disappearance can lag physical loss and depends on RMW discovery/lease behavior. The next graph check detects observed source/type/GID loss, not a guaranteed physical disconnect latency or physiological inactivity.

Close stops the executor, destroys owned subscriptions/node, shuts down its ROS context, and sends a scoped receipt before disconnecting IPC. The parent requires that receipt **and process exit** for `forced:false`. Cancel/deadline/child crash/shutdown failure/receipt absence remains explicit; forced cleanup keeps the host quarantined. Do not replace the host to infer recovery or interpret a killed process as glove stop confirmation. Native startup still in flight must settle before a clean receipt; an unresponsive runtime is terminated after the close deadline. Common cleanup has its own timeout, so configure it longer than the backend budget when you need to wait for the entire native receipt. Closing common reads does not stop the independently owned glove driver.

`host.api.stats()` exposes cumulative process opens, delivered callbacks and drained stdout/stderr byte counts. Each output stream is bounded at 1 MiB per lifetime; native log text is discarded and never forwarded as an error. `host.api.lastFailure` gives a sanitized backend code, including `backend-missing`; `host.api.lastCloseResult` includes native receipt and `processExited`. `.api.connection().descriptor.publishers` retains the verified startup graph. One host excludes concurrent inspection/acquisition and can reopen only after clean cleanup. This is in-process host ownership, not a lock across applications or processes.

The HaptX Node implementation, types, private process and server factory live together in `health-codec-node/src/integrations/haptx`; the root Node entry is a thin canonical export. Core imports never load that folder. Loss of the owner IPC channel starts an independent child shutdown deadline, covering unresolved asynchronous native initialization/shutdown. A native call that blocks the child JavaScript event loop while its parent is also gone still needs an external OS supervisor; the library does not claim an OS-level process-tree guarantee. No watchdog timer is created until parent loss.

## Host-pinned remote workflow

```ts
import { haptxRosServerModule } from 'health-codec-node/haptx/server';
import { startHealthDemoWorker } from 'health-codec-node/server';

// config is trusted host configuration:{host:{domainId:4,...},sourceId,bindings,device?:{...bounds}}.
const selected = haptxRosServerModule(config);
const server = await startHealthDemoWorker({
  ...selected,
  ownerId: 'configured-owner',
  deviceIds: ['glove'],
  sockets: false,
});
// Deliver server.url/token privately to the authorized app;do not log/publish the token.
```

The server factory snapshots and validates all binding/source/GID/backend settings before a native runtime can start. An explicit numeric ROS `domainId` is required. Remote `start`/`setup` always uses that fixed configuration; request data cannot replace modules, topics, GIDs, domains or callback limits. There are no remote commands or `.api` proxy. `list` is inert:it creates definitions without ROS initialization. The independently selected server entry reuses the shared framework-neutral request/response service, HTTP handler and optional socket server; HTTP-only installs need no `ws` peer.

```ts
import { connectHealthServer } from 'health-codec/api/remote';
import type { HaptxRosServerDefinitions } from 'health-codec-node/haptx/server';

const client = await connectHealthServer<HaptxRosServerDefinitions>(
  server.url,
  {
    token: server.token,
    timeoutMs: selected.timeoutMs + 1000,
  },
);

const glove = await client.start('glove');
const reading = await glove.getActivity(); // Native pose + typed raw.ros metadata.
await client.close();
const cleanup = await server.close(); // Inspect cleanup.forced.
```

Use `HaptxRosServerDefinitions<typeof bindings>` with a shared literal binding schema for exact selected-message hints. The remote schema is type-only and does not load a Node backend in the browser. Real browsers use only `health-codec/api/remote`, native fetch/module workers and the canonical health wire. Signed zeros, bigint clocks, typed arrays, unknown source fields and object identity survive that route. `glove.stream('events')` captures every selected message; `activity` selects pose. Await application callbacks or use the existing `consumeHealthStream` helper.

`haptxRosServerModule` returns the module URL, resource keys and coordinated budgets. Pass the complete result to **one** `createHealthService`/demo worker. Domain-wide resource keys exclude overlapping topic subsets and alternate source labels across subjects within that service. Only checked clean disconnect releases the lease; failed native cleanup retains the domain quarantine across new session workers. Replacing the service, starting another service/process, or changing the configured domain is not proof of recovery. Cross-service/distributed ownership belongs to the host deployment. This is passive subscription ownership, not glove-driver or actuator-stop ownership.

The returned common close bound exceeds the backend bound by 1000 ms by default (minimum 500 ms margin); the service cleanup budget adds 2000 ms more. Server-selected backend close is capped at 28s so the common30s cap retains its margin. Startup/read budget includes native startup plus cleanup allowance and is capped at 300s. Set the client timeout above that service budget; the default 35s remote timeout can be too short for a fresh ROS interface-generation startup. Do not shrink these budgets when composing host settings.

The demo binds loopback only and pins one owner. Production applications supply `authorize` through `createHealthService`, mapping their existing account/session authentication to the permitted subject, target user and `glove` device. Authorization is rechecked before egress; revoked results do not leave the service. This does not infer patient ownership, consent, sharing or Google Drive permissions from a ROS publisher ID. For storage or other business logic, wrap the trusted `createDevices(context)` registration and attach the shared awaited `onReading(reading,context)` callback; use `context.targetUserId` from the host grant. No persistence or fanout happens automatically.

The runnable [loopback example](../../../../health-codec-node/examples/haptx-ros-server.mjs) accepts a trusted host-config JSON path and a new private session-file path:

```sh
node packages/health-codec-node/examples/haptx-ros-server.mjs /absolute/host-config.json /absolute/private-session.json
```

The host JSON uses the configuration shown above and actual discovered bindings. The session file contains URL, ephemeral token and client timeout; exclusive creation avoids overwriting an existing file. Keep it out of source/public storage and delete it after use. The example prints no token or sensor readings, installs no runtime, and starts no ROS subscription until an authorized client starts `glove`. Ctrl+C closes the HTTP/session workers and their owned ROS children. OS filesystem permissions remain host/platform-specific.

## Final review and remaining gates

All 14 pinned records/38 fields, six message families, source/frame/clock policy, callback ownership, native process lifecycle, remote type hints, optional dependencies and package paths were reviewed. The final39 backend/boundary/server checks include real child/session/HTTP workers, parent loss, authorization revocation, retargeting denial and cleanup quarantine. Actual Edge module-worker HTTP and fresh offline two-package installation checks pass with a synthetic rclnodejs API. No real ROS/RMW/generated-message implementation, vendor driver, SDK or glove was executed. The existing47 core codec/device checks and core-only browser/worker evidence remain scoped to the pure/passive common contract.

Remaining HaptX work is access/runtime-dependent:authorized proprietary SDK/version/license/ABI/model/output/stop contracts; actual generated research-interface compatibility and RMW behavior; and matching hardware/firmware/OS acceptance. The public schema does not establish a G1/DK2 driver mapping or physical pneumatic stop. These gates stay explicit while the queue advances to Actronika Skinetic.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Events · App-supplied data · Core · haptxRosDevice

`health-codec/local/haptx` · [Type declarations](../../../dist/local/haptx.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `haptxRosDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor')` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getEvents()` | `result.data.events` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('events', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('events')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `close` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof haptxRosDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof haptxRosDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getEvents']>;
type Reply = Awaited<ReturnType<Device['getEvents']>>;
type EventsData = typeof result.data.events;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'events'
  | 'activity'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
