# Force Dimension SDK3.17.7 selected monitoring4/4

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/FORCE-DIMENSION-SERVER.md) · [API reference and types](#api-reference-and-types)

**Read the handle’s motion, force and torque.** Connect the host to the DHD runtime and select a device. This example monitors the handle.

**External resources** · [Force Dimension SDK](https://www.forcedimension.com/software/sdk)

<details>
<summary>Supported formats and testing limits</summary>

Selected DHD native monitoring and HTTP/socket worker

Synthetic ABI/SDK, browser and installed-package proof. Vendor runtime, physical hardware and managed output pending.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

## Quick start

1. [Install the packages](#what-to-install) and [prepare the inputs](#setup).
2. [Read activity once](#connect-and-read-once). Check the console for the result.
3. [Check the data fields](#readings-and-data-fields) or try an example below. The starter [closes the connection](#cleanup) for you.

[Show each reading](#subscribe-to-readings) · [Save full messages](#record-complete-readings) · [Handle errors and stops](#handle-events-and-stops) · [Try a command](#device-commands)

## What to install

Use Node.js 22.18 or newer. [Build the packages once](../../../docs/start/QUICKSTART.md#build-the-local-packages) if you do not have the archives. Copy `release/` into your app folder and run one of these commands there.

~~~sh
npm install ./release/health-codec-0.1.0.tgz

# For the Node host, use this instead
npm install ./release/health-codec-0.1.0.tgz ./release/health-codec-node-0.1.0.tgz
~~~

Run `health-codec-node` imports in Node.js 22.18+. For a browser UI, keep those imports on the [host](../../../docs/api/DEVICE-ACCESS.md#bootstrap-only-the-selected-backend).

### Activity · Host session · `forceDimensionDevice`

#### Setup

**Node host** · `health-codec-node` requires Python and the Force Dimension runtime.

[Find the connection settings and examples](../../../docs/haptics/FORCE-DIMENSION-SERVER.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `pythonExecutable`, `libraryPath`, `selection`, `mode`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import {
  forceDimensionDevice,
} from 'health-codec-node/force-dimension/device';

export async function runSensor({ options }) {
  const sensor = forceDimensionDevice(options);
  const health = createHealthApi({ sensor });

  try {
    const device = await health.start('sensor', {});

    // Start task
    const result = await device.getActivity();

    if (result.status !== 'ok') throw new Error(result.status);
    console.log(result.data);
    // End task
  } finally {
    await health.close();
  }
}
~~~

**What you should see** · The console shows the reading under `activity`. Look for `dhdGetPosition`, `dhdGetForce`, `dhdGetForceAndTorque`. The connection closes after the read.

To try force, change `device.getActivity()` to `device.getForce()` in the task. Look under `result.data.force`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Force | `device.getForce()` | `'force'` | `result.data.force` | `dhdGetForce`, `dhdGetForceAndTorque`, `dhdGetForceAndTorqueAndGripperForce` |
| Torque | `device.getTorque()` | `'torque'` | `result.data.torque` | `dhdGetForceAndTorque`, `dhdGetForceAndTorqueAndGripperForce` |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `dhdGetPosition`, `dhdGetForce`, `dhdGetForceAndTorque`, `dhdGetForceAndTorqueAndGripperForce`, `dhdGetOrientationRad` |
| Profile or device status | `device.getProfile()` | — | `result.data.profile` | See format below |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `readBatch`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data?.dhdGetPosition, data?.dhdGetForce);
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
  for await (const reading of device.stream('activity')) {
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
const live = device.subscribe('activity', {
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

#### Device commands

Request `status` through the shared command API.

~~~js
const response = await device.command('status');
console.log(response);
~~~

Inspect the reader with `device.api.stats()` before closing the connection.

#### Cleanup

1. To end a subscription early, call `await live.stop()` outside the callback. Inside the callback, return `false`.
2. For the complete readings example, leave the loop with `break` and await the final write.
3. Keep `await health.close()` in `finally` as shown above. Use `await device.disconnect()` instead when other devices must stay connected.

[API reference and types for `forceDimensionDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Owned protocol/native contract folder. [integration.json](integration.json) lists source ownership and routes. See [selected baseline/server setup](../../../docs/haptics/FORCE-DIMENSION-SERVER.md),[common device workflow](../../../docs/haptics/FORCE-DIMENSION-DEVICE.md),[native monitoring](../../../docs/haptics/FORCE-DIMENSION-MONITORING.md) and [pure contract scope](../../../docs/haptics/FORCE-DIMENSION.md).

`native-catalog.ts` contains generated SDK3.17.7 ABI facts. `reads.ts` owns selected typed native-read receipt validation. The public import is `health-codec/local/force-dimension`. It does not connect to hardware or supply an FFI backend.

`health-codec-node/force-dimension` is the separately selected stdlib Python/ctypes monitoring host. Native SDK libraries/drivers are supplied by the host;servo/control output remains separate work. Browser clients will use an explicitly configured gateway;JavaScript timers will not drive a native servo loop.

`health-codec-node/force-dimension/device` owns the canonical common factory,typed selected getter/stream routes,awaited observation callback and lifecycle/status/native escape hatch. `health-codec-node/force-dimension/server` adds exact audience filtering,pinned setup and mandatory service-local serial reservation/quarantine. Selected monitoring4/4 is complete;vendor/native ABI/physical/managed-output acceptance remains separate.

<!-- generated driver guide -->

## Force Dimension: selected monitoring baseline4/4

The selected software monitoring baseline is complete:the [pure contract toolbox](../../../docs/haptics/FORCE-DIMENSION.md), [optional DHD native host](../../../docs/haptics/FORCE-DIMENSION-MONITORING.md), [typed common workflow](../../../docs/haptics/FORCE-DIMENSION-DEVICE.md), and authenticated HTTP/socket hosting are independently selected. This is the 21-reader DHD3.17.7 BRAKE-monitoring route, not a full233-call native executor or actuator controller. Vendor SDK/ABI and physical acceptance remain separate priority 1 work.

```js
import { forceDimensionServerModule } from 'health-codec-node/force-dimension/server';
import { startHealthDemoWorker } from 'health-codec-node/server';

const registry = forceDimensionServerModule({
  device: {
    pythonExecutable: '/absolute/path/to/python3',
    libraryPath: '/absolute/path/to/libdhd.so',
    selection: { index: 0, serialNumber: 12345 },
    mode: 'brake-monitor',
    operations: ['dhdGetPosition', 'dhdGetForceAndTorque', 'dhdGetStatus'],
  },
  audience: [{ subject: 'owner', targetUserId: 'owner' }],
});
const host = await startHealthDemoWorker({
  ...registry,
  ownerId: 'owner',
  deviceIds: ['device'],
  sockets: false,
});
// Give your client host.url and host.token through your application's own channel.
// Keep the host alive for the session,then await host.close().
```

```js
import { connectHealthServer } from 'health-codec/api/remote';

const client = await connectHealthServer(hostUrl, { token: hostToken });

try {
  const device = await client.start('device');
  const readings = await device.getData({
    force: undefined,
    torque: undefined,
  });
  for await (const reading of device.stream('activity')) {
    await saveToYourApp(reading);
    break; // Ends this consumer;disconnect/close retires the native session.
  }
  const status = await device.command('status');
} finally {
  await client.close();
}
```

`hostUrl`, `hostToken` and `saveToYourApp` belong to your application. Supply real installed interpreter/SDK paths and the selected device's serial/index. The demo binds locally and issues a runtime token. HTTP requires only core+Node; `sockets:true` explicitly selects the existing optional `ws` backend. Configure the existing server's `allowedOrigins` for your browser client origin. No Python interpreter, SDK, driver or other backend is installed/downloaded by this registry.

For concrete TypeScript remote hints, use `connectHealthServer<ForceDimensionServerDefinitions<typeof readers>>()`, where `readers` is the same readonly native-reader tuple used by the host. `ForceDimensionServerDefinitions` comes from `health-codec-node/force-dimension/server`. The wire supports both browser and Node clients; the original local `.api` remains host-only.

## Authentication,sharing and ownership

The outer service's `authorize(auth)` authenticates the caller and supplies exact `subject`, `targetUserId` and `deviceIds`. The registry independently filters its single `device` registration against1..64 configured exact subject+target pairs. Unlisted pairs receive no device registration. A serial number does not identify a patient or establish ownership/consent; the application supplies those relationships. A command cannot change the grant by supplying a target in its request.

Only granted selected-device data is forwarded. The allowed remote commands are exactly `status`; native calls, arbitrary SDK writers, callbacks, program/module loaders and actuator modes are not remote operations. Remote setup input is ignored in favor of the host-pinned setup. It cannot replace executable/SDK/custom bridge paths, selection, mode, reader list or limits. Registry construction validates/snapshots JSON-only data without starting Python or touching hardware. Host-only `bridgePath` permits an explicitly trusted compatible bridge or test shim, never remote code selection.

The registry always returns `resourceKeys:{device:'force-dimension:serial:<serial>'}`. Pass **all** returned fields intact to `createHealthService`/`startHealthDemoWorker`. Changing library paths or reader lists cannot rename this resource. It excludes competing sessions across workers in that service from setup until acknowledged disconnect. It does not create OS/distributed locks or global ownership across separate service instances. The SDK and local serial reservation remain independent protections.

A single owner acquires this native SDK handle at a time. Multiple viewers should consume your application's authorized shared output from that owner, for example with the existing registration `onReading` callback, rather than independently opening the same native hardware. There is no automatic persistence, fan-out database or patient attribution inferred from samples.

The shared worker also acknowledges that a lifecycle request for a registry-filtered device ran no device setup. This releases only that attempted per-handle reservation. Active sibling aliases remain reserved by their own generations. A principal filtered out by the registry cannot retain the serial merely by attempting start.

## Framework-neutral backend integration

Use `createHealthService({...registry,authorize})` for an existing application. Its `request(auth,sessionId,command,{signal})` returns the canonical encoded reply and session ID, ready to forward through an HTTP/socket framework. The service reauthorizes before egress, including a native read that was already pending when access was revoked. The existing HTTP/socket adapters and demo worker use the same request/response path.

The JSON registry deliberately excludes callbacks and arbitrary modules. For host business logic, write a trusted module exporting `createDevices(context)`, construct `forceDimensionDevice` there, and use `exposeHealthDevice(definition,undefined,{commands:['status'],onReading})` from `health-codec-node/server`. Its awaited callback receives the common typed reading and authenticated context; your application owns permissions, storage and forwarding. Native `.api` is available only in that local module. No second native pipeline or application data format is required.

## Cleanup,quarantine and setup recovery

`cleanupTimeoutMs` is the native close grace plus 2000 ms. The operation budget is at least 30000 ms and normally exceeds the configured native request timeout by 1000 ms, capped at 300000 ms. At that cap, the common operation may cancel the native request first; uncertainty remains visible. These budgets bound supervision, not a guarantee of OS exit or physical stop.

Native stop and close acknowledgements are independent of process death. Failed stop/close, blocked startup, process crash or forced cleanup retains the service's serial quarantine even after the worker/process exits. Another session receives `busy`; time passing and reconnection do not clear it. Recover the native/device condition before intentionally replacing that service. `host.close()` reports `forced:true` when cleanup was unconfirmed.

Known interpreter spawn failure and pre-open SDK loader/version/identity failures are different facts. When no child was created, or the native host confirms no handle opened, the close report says `noHandleOpened:true` without inventing a stop acknowledgement. A wrong-serial opened handle is stopped/closed independently and must acknowledge cleanup. Confirmed pre-open/owned cleanup failures do not create native quarantine; the normal session disconnect still releases its service reservation. No SDK installation or retry loop runs automatically.

Read data retains each original native operation's return discriminant, outputs and raw error bytes. SDK errors are delivered once as data receipts rather than discarded/retried as missing measurements. Generic `status:'ok'` means a valid receipt was delivered, not that all native calls succeeded. Applied-force feedback, wrist-joint angles, source clocks and matrix layout keep the same semantics as the local/common APIs. There is no servo loop or physical output dispatch in this registry.

## CLI demo

Save the object passed to `forceDimensionServerModule` as a trusted JSON file, then run:

```sh
node packages/health-codec-node/examples/force-dimension-server.mjs /absolute/trusted-config.json owner
# Add --sockets only when choosing the optional socket backend.
```

The CLI caps configuration at 64 KiB, prints the runtime URL/token once, and closes on SIGINT/SIGTERM. Keep runtime credentials out of package files. As with the programmatic API, the interpreter/SDK paths are explicit and the SDK must already be installed.

## Evidence and scope

17 server checks cover strict/inert config, pinned setup, exact audiences/outer grants, filtered-source reservation release, mandatory serial exclusivity, authenticated actual HTTP/socket workers, raw SDK error bytes, native data/streams, revocation before egress, restored authorization after unconfirmed revoked cleanup, clean missing-backend/identity/version failures and unconfirmed startup/stop/close/crash quarantine. Four shared-resource checks protect aliases and failed cleanup. A real headless browser module worker runs authenticated HTTP monitoring against the isolated native shim.

130 focused checks pass:18 new server/shared-resource cases plus 112 affected cases across native/common/core, shared cleanup/haptics supervision and Haply server hosting. Strict remote/registry declarations and a real offline core+Node install exercise HTTP hosting without optional backends, workspace links or SDK binaries. Native tests use an original synthetic ABI shim, not the vendor SDK or physical motion. Packaging is checked without publishing.

The next force-feedback candidate is OpenHaptics, followed by Novint/libnifalcon. Force Dimension's actual vendor loading/ABI/OS, firmware/initialization, physical device state and sustained throughput remain priority 1, last. Wider SDK diagnostics/expert/DRD controls and managed output remain separate unimplemented routes; the selected4/4 baseline does not claim them.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · Host session · Node · forceDimensionDevice

`health-codec-node/force-dimension/device` · [Type declarations](../../../../health-codec-node/src/force-dimension-device.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `forceDimensionDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getForce()` | `result.data.force` |
| `await device.getTorque()` | `result.data.torque` |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('activity', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('activity')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('status')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `readBatch`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof forceDimensionDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof forceDimensionDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getActivity']>;
type Reply = Awaited<ReturnType<Device['getActivity']>>;
type ActivityData = typeof result.data.activity;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'force'
  | 'torque'
  | 'activity'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
