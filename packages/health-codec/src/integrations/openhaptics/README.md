# OpenHaptics selected monitoring4/4

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../docs/haptics/OPENHAPTICS-SERVER.md) · [Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

**Selected HD/HL native monitoring and worker HTTP/socket**

Pinned ABI contracts and synthetic SDK/browser/package proofs. Real SDK/platform/hardware and managed output pending.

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

### Host session · `openHapticsDevice`

#### Setup

**Node host** · `health-codec-node` requires Python, the bridge library and OpenHaptics runtime.

Supply `options` when creating the driver. See the [driver guide](../../../docs/haptics/OPENHAPTICS-SERVER.md) for the accepted values. Pass the [connection or input settings](../../../docs/haptics/OPENHAPTICS-SERVER.md) as `setup`.

`options` uses `OpenHapticsDeviceOptions { pythonExecutable, bridgeLibraryPath, libraryPath, profile, selection, mode }`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { openHapticsDevice } from 'health-codec-node/openhaptics/device';

const sensor = openHapticsDevice(options);
const health = createHealthApi({ sensor });
~~~

#### Connect and read once

~~~js
try {
  const device = await health.start('sensor', setup);

  const result = await device.getActivity();

  if (result.status === 'ok') {
    console.log(result.data.activity);
  } else {
    console.error(result.status);
  }
} finally {
  await health.close();
}
~~~

#### Readings and data fields

| While connected | `openHapticsDevice` |
| --- | --- |
| Read once | `getForce()`, `getTorque()`, `getActivity()`, `getProfile()` |
| Stream names | `activity`, `force`, `torque` |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `readBatch`, `close`, `stats` |

| Metric | Fields on the callback’s first argument |
| --- | --- |
| `activity` | `HD_CURRENT_BUTTONS`, `HD_CURRENT_SAFETY_SWITCH`, `HD_CURRENT_INKWELL_SWITCH`, `HD_CURRENT_ENCODER_VALUES`, `HD_CURRENT_POSITION` |
| `force` | `HD_CURRENT_FORCE` |
| `torque` | `HD_CURRENT_TORQUE`, `HD_CURRENT_JOINT_TORQUE`, `HD_CURRENT_GIMBAL_TORQUE` |

Keep the imports and setup above. Inside `try`, replace the read and its result check with one example below.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data?.HD_CURRENT_BUTTONS, data?.HD_CURRENT_SAFETY_SWITCH);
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

The driver defines the inputs and available metrics. The [shared API](../../../docs/api/DEVICE-ACCESS.md) manages startup, read status and cleanup. Use `result.raw` for the original payload and `device.api` for driver methods while connected.

Use one reader at a time on a shared stream. [Callbacks and recording](../../../docs/api/RECORDING.md) · [Application examples](../../../examples/README.md)

<!-- end overview -->

Owned native-contract and monitoring workflow folder. [integration.json](integration.json) lists routes and source ownership. See [native contracts](../../../docs/haptics/OPENHAPTICS.md),[common setup/getters/streams](../../../docs/haptics/OPENHAPTICS-DEVICE.md),and [server setup / selected4/4 baseline](../../../docs/haptics/OPENHAPTICS-SERVER.md).

`native-catalog.ts` contains independently extracted ABI facts for the official Windows3.5.0 and Linux3.4-0 artifacts. `reads.ts` owns49 selected typed HD read receipt formats and bounded validation. `source.json` pins inspected headers/manuals/license hashes. Public import:`health-codec/local/openhaptics`.

The pure core entry does not load an SDK,open a device,create an OpenGL/HL context or run a scheduler. Every model/driver/ABI/physical claim remains explicitly separate.

Optional native monitoring lives in [the Node owner](../../../../health-codec-node/src/integrations/openhaptics/README.md) through `health-codec-node/openhaptics`;the canonical common factory is `openHapticsDevice` at `health-codec-node/openhaptics/device`. `health-codec-node/openhaptics/server` adds authenticated HTTP/socket hosting and mandatory byte-serial ownership/quarantine. Core receipts and generated facts stay independent. [device-source.json](device-source.json) records the common contract;[server-source.json](server-source.json) records the selected4/4 server review. No vendor/native-runtime/physical/managed-output acceptance is implied.

<!-- generated driver guide -->

## OpenHaptics selected monitoring baseline4/4

The selected software route now includes [pure HD/HL contracts](../../../docs/haptics/OPENHAPTICS.md),the [optional native monitor](../../../../health-codec-node/OPENHAPTICS.md),the [typed common workflow](../../../docs/haptics/OPENHAPTICS-DEVICE.md),and authenticated HTTP/socket hosting. It executes the49 selected HD getter formats through a stopped-scheduler monitor. The122 HD/HL ABI descriptors per reviewed profile are references,not a full native executor. Vendor SDK/driver/device/Linux-runtime acceptance and wider HDU/QuickHaptics/HL rendering/managed output remain separate work.

```js
import { openHapticsServerModule } from 'health-codec-node/openhaptics/server';
import { startHealthDemoWorker } from 'health-codec-node/server';

const config = {
  device: {
    pythonExecutable: '/absolute/path/to/python3',
    bridgeLibraryPath: '/absolute/path/to/health-codec-monitor.so',
    libraryPath: '/absolute/path/to/libHD.so',
    profile: 'linux-3.4-0-amd64',
    selection: {
      configName: 'my-configured-device',
      serialNumber: new Uint8Array([/* exact serial bytes */]),
    },
    mode: 'stopped-scheduler-monitor',
    reads: [
      {
        parameter: 'HD_CURRENT_POSITION',
        accessor: 'hdGetDoublev',
        count: 3,
      },
      {
        parameter: 'HD_CURRENT_ENCODER_VALUES',
        accessor: 'hdGetLongv',
        count: 6,
      },
      { parameter: 'HD_CURRENT_FORCE', accessor: 'hdGetDoublev', count: 3 },
    ],
  },
  audience: [{ subject: 'owner', targetUserId: 'owner' }],
};
const registry = openHapticsServerModule(config);
const host = await startHealthDemoWorker({
  ...registry,
  ownerId: 'owner',
  deviceIds: ['device'],
  sockets: false,
});
// Deliver host.url / host.token through your application's own authorized channel.
// Keep the host alive for this session,then await host.close().
```

```js
import { connectHealthServer } from 'health-codec/api/remote';

const client = await connectHealthServer(hostUrl, { token: hostToken });

try {
  const arm = await client.start('device');
  const activity = await arm.getActivity();
  if (activity.status === 'ok') {
    const encoders = activity.data.activity.HD_CURRENT_ENCODER_VALUES;
    if (encoders.kind === 'success') console.log(encoders.values); // bigint counts
  }
  for await (const reading of arm.stream('activity')) {
    await saveToYourApp(reading);
    break; // Return this consumer;the session remains until disconnect/close.
  }
  const status = await arm.command('status');
} finally {
  await client.close();
}
```

`hostUrl`,`hostToken` and `saveToYourApp` belong to your application. Configure real installed paths and the independently identified serial/configuration. Windows uses the reviewed Windows profile and DLLs. The [native build guide](../../../../health-codec-node/OPENHAPTICS.md#explicit-native-build) explains header hashes,compiled FFI/read-plan handshake,SDK dependencies and explicit setup. No SDK,driver,compiler,Python interpreter or unrelated backend is installed/downloaded by this registry.

The demo binds to loopback and issues a runtime token. HTTP requires only core+Node. `sockets:true` explicitly selects the optional existing `ws` backend. Browser clients require the server's `allowedOrigins` to include their origin. For concrete remote TypeScript hints,use `connectHealthServer<OpenHapticsServerDefinitions<typeof reads>>()`,where `reads` is the same readonly parameter/accessor/count tuple chosen by the host. `OpenHapticsServerDefinitions` comes from `health-codec-node/openhaptics/server`. Native `.api` stays inside the host worker;remote metric/raw hints retain the exact selected receipt types.

## Admission,sharing and reservations

The outer service's `authorize(auth)` supplies the authenticated `subject`,`targetUserId` and granted `deviceIds`. The registry independently admits only1..64 configured exact subject+target pairs. Unlisted pairs receive no registration or native setup. A serial number does not identify a patient,prove ownership,or grant consent/sharing. Your application supplies those relationships. Supplying a different target in a request cannot change its authenticated grant.

Only `status` is exposed as a remote command. Remote setup payloads are ignored in favor of host-pinned setup;they cannot select executables,SDK/bridge paths,profile,config name,serial,mode,accessors,buffer sizes,callbacks or module loaders. Registry construction snapshots validated bounded canonical-wire data and performs no SDK/device work. It rejects application callbacks and lifetime signals;use a trusted local module for those.

The mandatory service resource is `openhaptics:serial:<SHA256 of exact serial bytes>`. It never decodes/coerces serials or derives ownership from SDK paths,configuration names,readers,profile or audience. The fixed-size key supports even the maximum reviewed serial-byte length. Changing paths/config aliases cannot rename that physical selection. This hash is a stable resource identifier,not authentication,encryption or a privacy promise.

Pass **all returned registry fields intact** to `createHealthService`/`startHealthDemoWorker`. The reservation spans native workers in that service until acknowledged disconnect. It is not an OS/distributed lock across independent services. The local native client's serial reservation and vendor driver's own admission remain separate protections. A registry-filtered principal cannot squat on the serial by attempting unauthorized start;the shared worker acknowledges that the filtered lifecycle attempt performed no setup without releasing active sibling aliases.

One session owns the selected SDK device at a time. To support multiple viewers,have that owner feed your application's authorized shared output,for example using the existing `onReading` hook. Do not have each viewer independently acquire the same hardware. Persistence,fan-out,ownership changes and patient attribution belong to the application.

## Framework-neutral business logic

Use `createHealthService({...registry,authorize})` with your existing HTTP/socket application. Its `request(auth,sessionId,command,{signal})` returns the canonical encoded response plus session ID. Reauthorization occurs before data egress,including a native read already pending when access was revoked. The demo and existing transport adapters use that same request/response interface.

For callbacks/storage/processing,write a trusted module exporting `createDevices(context)`,construct `openHapticsDevice` there,and return `exposeHealthDevice(definition,undefined,{commands:['status'],onReading})` from `health-codec-node/server`. The awaited `onReading` callback receives the typed common reading and authenticated context. Keep a stable host resource map derived from the same exact selected serial and preserve the registry's admission/cleanup policy. Native `.api` is available only in that local module. No second application data format or native pipeline is required.

Each common getter/stream reading still uses one native coherent frame. Generic `getData` metrics are sequential separate frames. Native error/incomplete discriminants,original errors/handles,raw buffers,string bytes,bigint counts and negative zero survive canonical wire transfer. Outer `status:'ok'` means delivery of valid receipts,not success of every native getter. Commanded force/torque is not measured contact load. No acquisition clock,unit conversion,coordinate transform or clinical interpretation is invented.

## Cleanup and quarantine

`cleanupTimeoutMs` is the configured native close grace plus2000ms. The operation budget is at least30000ms and normally exceeds the native request timeout by1000ms,capped at300000ms. At that cap,the common operation may cancel first. These bound supervision,not OS-exit timing or physical stop acceptance.

Native force-disable/readback and device-disable acknowledgements remain distinct from process exit. Failed force guard,failed close,blocked initialization/read,crash or forced cleanup retains the service's serial quarantine even after the worker and native child exit. Competing sessions receive `busy`;restoring authorization,reconnecting or waiting does not clear it. Recover the native/device condition before intentionally replacing that service. Service/demo close reports `forced:true` for unconfirmed cleanup.

Confirmed missing-interpreter/bridge/SDK failures before a handle opens do not invent a force-off acknowledgement and do not quarantine an unopened device. A serial mismatch after opening must independently acknowledge force-off and device-disable before release. A rejected native callback/frame proof remains in `frameFailure`;when cleanup is fully acknowledged,the reservation can be released. Original cleanup diagnostics are retained through the selected common status/close contract.

The scheduler never starts and no actuator setter/calibration/HL renderer is dispatched by this registry. Driver/SDK/hardware behavior remains unverified;quarantine is software resource handling,not physical safety acceptance.

## Canonical-wire CLI configuration

Keep serial bytes as `Uint8Array` in the programmatic configuration. For the CLI,save that same object using the existing canonical wire codec:

```js
import { writeFile } from 'node:fs/promises';
import { encodeHealthWire } from 'health-codec/rpc/wire';

await writeFile(
  '/absolute/config.health-wire.json',
  encodeHealthWire(config),
);
```

```sh
node packages/health-codec-node/examples/openhaptics-server.mjs /absolute/config.health-wire.json owner
# Add --sockets only when selecting the optional socket backend.
```

`config` is the object passed to `openHapticsServerModule`,not the returned module URL/options. This is the existing health-wire JSON envelope;there is no alternative base64/array/string serial convention. The CLI requires an absolute path,caps input at64KiB,validates the registry,prints its runtime URL/token once,and registers SIGINT/SIGTERM cleanup. Keep runtime credentials out of package/config files. Abrupt OS termination still relies on the existing parent-loss/native watchdog behavior rather than an invented acknowledgement.

## Evidence and scope

19 selected server checks cover strict inert config,byte-serial/path aliases,exact audiences,outer grants,filtered-source reservation release,exclusive reservations,all49 formats,real HTTP/socket workers,native errors,revocation before egress,restored-access quarantine,pre-open recovery,serial mismatch,blocked startup,force/close errors,crash and rejected-frame diagnostics. Fifteen affected shared-resource/cleanup/haptics-supervision checks also pass. The selected common workflow and strict local/remote hints are checked alongside them. A real headless Edge module worker runs authenticated HTTP,and an offline core+Node install exercises HTTP without optional backends,SDK binaries or workspace links.

All native software checks use our original compiled Windows64 monitor and synthetic HDAPI. No vendor SDK binary,physical device,servo scheduler or actuator output has run. Linux runtime/ABI,driver/model/firmware/physical/throughput acceptance remains priority1,last. The next force-feedback candidate is **Novint/libnifalcon**;full HL/HDU/QuickHaptics and managed output remain separate routes rather than implied by this selected4/4 baseline.
