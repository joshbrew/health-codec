# Novint Falcon selected monitoring4/4

<!-- generated overview -->

[All drivers](../README.md) / [Haptics and input devices](../README.md#haptics-and-input-devices) · [Detailed guide](../../../docs/haptics/NOVINT-FALCON-SERVER.md) · [API reference and types](#api-reference-and-types)

**Track the movement of a Falcon handle.** Select the device driver and provide the matching firmware. This reader monitors position.

**External resources** · [libusb device API](https://libusb.sourceforge.io/api-1.0/group__libusb__dev.html) · [USB transfers](https://libusb.sourceforge.io/api-1.0/group__libusb__syncio.html)

<details>
<summary>Supported formats and testing limits</summary>

Selected FTD2XX/libusb monitoring and worker HTTP/socket

Reference formatter, synthetic native driver and browser/package proofs. Firmware, real driver/platform and output acceptance pending.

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

### Activity · Host session · `novintFalconDevice`

#### Setup

**Node host** · `health-codec-node` requires Python, the chosen backend library and matching firmware.

[Find the connection settings and examples](../../../docs/haptics/NOVINT-FALCON-SERVER.md).

| Pass in | Where it comes from |
| --- | --- |
| `options` | Settings for this driver. Include `pythonExecutable`, `libraryPath`, `backend`, `firmware`, `selection`, `mode`. |

#### Connect and read once

Save this as `sensor.mjs` in your Node app. Run it with `await runSensor({ options })`.

~~~js
import { createHealthApi } from 'health-codec/api';
import { novintFalconDevice } from 'health-codec-node/novint-falcon/device';

export async function runSensor({ options }) {
  const sensor = novintFalconDevice(options);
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

**What you should see** · The console shows the reading under `activity`. Look for `frames`. The connection closes after the read.

To try profile or device status, change `device.getActivity()` to `device.getProfile()` in the task. Look under `result.data.profile`.

**No data?** Check that the source is sending data. Run `console.log(device.capabilities())` inside the task to see which readings your setup enabled.

#### Readings and data fields

| Reading | Read once | Subscribe with | Where to find it | Data fields |
| --- | --- | --- | --- | --- |
| Activity | `device.getActivity()` | `'activity'` | `result.data.activity` | `frames` |
| Profile or device status | `device.getProfile()` | — | `result.data.profile` | See format below |

Use `result.data` for the decoded reading and `result.raw` for the original response. The first argument to your callback is the decoded value.

<details>
<summary>Commands and driver methods</summary>

Use these while connected. `device.api` gives you this driver’s own methods. Check `device.capabilities()` for commands enabled on your device.

| Where to look | Available names |
| --- | --- |
| Commands | `device.command('status')` |
| `device.api` | `connection`, `stats` |
| `device.api.connection()` | `metadata`, `read`, `close`, `stats` |

</details>

**Try another task** · Replace only the lines between `// Start task` and `// End task` with one example below. Run the same function again.

For examples that call `saveBatch`, add `const saveBatch = async (rows) => console.log(rows);` above the function to preview test data. Replace the log with your storage code to keep the readings.

#### Subscribe to readings

The callback stops after ten readings. Remove the return line for continuous use and call `await live.stop()` from the Stop button.

~~~js
let count = 0;
const live = device.subscribe('activity', (data) => {
  console.log(data?.frames);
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

[API reference and types for `novintFalconDevice`](#api-1)

[More examples](../../../examples/README.md) · [Device setup](../../../docs/api/DEVICE-ACCESS.md) · [Recording guide](../../../docs/api/RECORDING.md)

<!-- end overview -->

Owned protocol folder. [integration.json](integration.json) lists source and protocol pointers. See [setup,packet types,source discrepancies and native plan](../../../docs/haptics/NOVINT-FALCON.md).

`codec.ts` owns the independent16-byte response decoder,fragment parser,pure command representation and single-packet FTDI status boundary. `contract.ts` contains pinned source facts and operation effects;it is not a C++ ABI binding. `source.json` records upstream file/archive hashes. `NOTICE` records attribution and external dependency boundaries. Public entry:`health-codec/local/novint-falcon`.

Stage1/4 is SDK/driver/firmware/thread/device independent. The separately selected [Windows native owner](../../../../health-codec-node/NOVINT-FALCON.md) implements explicit zero-command monitoring with preloaded firmware. The same explicit factory also selects the libusb owner with raw USB status/serial descriptor types. Native stage2/4 and common handles3/4 are implemented;authenticated server review is complete for selected monitoring4/4. No firmware image or arbitrary writer is shipped.

The canonical [common device handle3/4](../../../docs/haptics/NOVINT-FALCON-DEVICE.md) adds pinned setup,typed activity/profile,streams and awaited observation callbacks through `health-codec-node/novint-falcon/device`. Registering it is inert;native tools and packet forms remain backend-specific. Authenticated server ownership is implemented through the separate /server entry.

The [selected monitoring baseline4/4](../../../docs/haptics/NOVINT-FALCON-SERVER.md) now includes `health-codec-node/novint-falcon/server`:authenticated HTTP/socket workers,pinned setup,exact audience,mandatory resource aliases and retained cleanup quarantine.

<!-- generated driver guide -->

## Novint Falcon selected monitoring4/4

The selected software monitoring baseline now includes pinned packet tools, optional native FTD2XX/libusb owners, typed common handles and authenticated server ownership. These are monitoring routes with explicit fixed-zero device exchanges. Managed actuation, kinematics, firmware loading and physical/vendor-library acceptance are separate. No physical stop acknowledgement is inferred.

`health-codec-node/novint-falcon/server` exports `novintFalconServerModule`. It builds an inert data-only registry for the existing HTTP/socket service. Only the selected device/backend is registered. Native libraries, drivers, Python and firmware remain explicit external requirements; the library installs none automatically. HTTP uses Node's built-in transport; sockets load the optional `ws` backend only when explicitly enabled.

```js
import { novintFalconServerModule } from 'health-codec-node/novint-falcon/server';
import { startHealthDemoWorker } from 'health-codec-node/server';
import { connectHealthServer } from 'health-codec/api/remote';

const registry = novintFalconServerModule({
  resourceId: 'lab-falcon-1',
  audience: [{ subject: 'owner', targetUserId: 'owner' }],
  device: {
    pythonExecutable: 'C:/Python311/python.exe',
    libraryPath: 'C:/trusted-ftdi/ftd2xx64.dll',
    backend: 'ftd2xx-windows-x64',
    firmware: 'preloaded',
    selection: { serialNumber: new TextEncoder().encode('YOUR_SERIAL') },
    mode: 'zero-command-monitor',
  },
});
const host = await startHealthDemoWorker({
  ...registry,
  ownerId: 'owner',
  deviceIds: ['device'],
  sockets: false,
});
let client;

try {
  client = await connectHealthServer(host.url, { token: host.token });
  const arm = await client.start('device');
  const reading = await arm.getActivity();
  if (reading.status === 'ok')
    console.log(reading.data.activity.frames, reading.raw);
  console.log(await arm.getProfile());
  console.log(await arm.command('status'));
  await arm.disconnect();
} finally {
  await client?.close();
  await host.close();
}
```

The demo binds loopback only and issues an ephemeral runtime token; it does not persist credentials or start acquiring on construction. For a deployed HTTP application use `createHealthService({...registry, authorize})` and `createHealthRequestHandler(service)`, supplying your application's authenticated `{subject, targetUserId, deviceIds}` grant. The framework-neutral `service.request()` returns an encoded response for other request/response or socket servers. See [the shared server guide](../../../docs/api/SERVER.md) for authorization, business hooks, transport limits and custom registries.

For sockets, explicitly set `sockets: true`, install the optional backend in the host application, and use `healthSocketTransport(socketUrl,{token})` with `connectHealthServer`. The device API and canonical health-wire data remain the same. A browser requires only the core remote client, not Python, USB access or a native library.

## Selected setup and typed results

The host may instead choose `backend: 'libusb-1.0'` with the explicit library path and physical-path/LANGID/raw-serial selection from the [native guide](../../../../health-codec-node/NOVINT-FALCON.md). The [common guide](../../../docs/haptics/NOVINT-FALCON-DEVICE.md) documents every activity/profile/callback field. The registry pins backend, paths, identity, preloaded-firmware assertion, zero-command mode and transfer/lifecycle limits. Remote setup data cannot change them or introduce a callback, module loader, firmware uploader or writer.

Use `connectHealthServer<NovintFalconServerDefinitions<'libusb-1.0'>>(url,{token})` in TypeScript, importing that type from `health-codec-node/novint-falcon/server`. It is a type-only import; the browser runtime still uses only `health-codec/api/remote`. Choose `'ftd2xx-windows-x64'` for D2XX-specific hints. Backend-specific profile, raw packets and cleanup hints survive the remote handle; the local native `.api` does not cross RPC.

Remote reads advertise activity/profile and activity streaming. Each activity request performs one explicit native zero-command exchange and preserves every decoded packet and its original native response. D2XX retains read chunks; libusb retains each transfer, FTDI status prefix, payload and signed transfer status. The mandatory startup exchange stays in profile, without replay, extra acquisition or fabricated sample clocks. Encoder counts, button/homing bits and opaque raw bytes are not converted into measured force, Cartesian position or timestamped events. Unsupported getters remain unsupported.

`status` is the only exposed common command. It reports counters, lifecycle, pinned selection, native statistics and the last cleanup snapshot without native polling. It retains the server's reserved status lane; terminal close remains independent. Output commands, native methods, arbitrary reads and library paths cannot be called through the command channel. Native startup/read/cleanup diagnostics remain available as declared typed data, without uncontrolled native exception text.

## Authentication and physical ownership

The registry requires1..64 unique exact `{subject,targetUserId}` audience pairs. Both the host authorization grant's device allowlist and the registry audience must permit registration. A serial number, resource ID or matching subject alone is not patient attribution, sharing permission or consent. The application owns those relationships. A filtered principal receives no device and cannot reserve one by trying unauthorized setup.

`resourceId` is a required stable host-defined identity for one physical Falcon. Reuse it across USB/FTDI, native paths, addresses and serial aliases for that same device. It is not automatically derived by pretending USB UTF-16 descriptors and D2XX serial bytes are the same representation. The service uses `novint-falcon:resource:` plus SHA256 of the exact ID as its reservation key. Changing a patient/audience does not create a second physical device.

The trusted registry URL carries this mandatory alias in canonical health-wire metadata. `createHealthService` supplies it even if the caller omits the returned `resourceKeys` map; a conflicting override rejects before any worker starts. The Novint registry also verifies the annotation against its pinned configuration, so removing/changing it cannot silently disable reservation and still start native setup. The map is privately snapshotted and cannot be retargeted by later caller mutation.

Custom host registries can use the shared `withRequiredHealthResources(moduleUrl,{device: key})` helper. It returns a new annotated local module URL without loading code. Use `exposeHealthDevice` in that trusted module to add awaited `onReading` business hooks or validated request mappings; the host module should verify its annotation against its own configuration. The built-in Novint registry intentionally accepts data only. None of these registry URLs or annotations are accepted from network request data.

Reservations span authenticated session workers from setup until confirmed disconnect/session cleanup. They are service-local, not distributed or OS-wide hardware locks. Native driver/interface ownership remains necessary. Do not create several independent service instances for one physical device and assume their in-memory reservations are shared.

Authorization is checked before dispatch and again before data leaves the service. Revocation or a changed subject/target/device grant blocks pending egress and closes the session. Restoring authorization does not clear a retained cleanup quarantine. Request and stream credits remain bounded; paused consumers do not cause native prefetch or an adapter heartbeat. The native idle lease still applies.

## Cleanup and completion boundary

The host awaits actual native process exit and the declared backend receipts. Successful D2XX cleanup requires the checked driver close and fixed-zero-write result. libusb separately records interface release, return from void close/context-exit and fixed-zero-write completion. `nativeCloseAcknowledged: false` for libusb and `physicalStopAcknowledged: false` for both remain explicit. A completed zero write is not a physical motor-stop acknowledgement.

Blocked startup/read/close, failed zero output, failed interface/driver close or unconfirmed worker shutdown retains resource quarantine after child exit. Another session receives `busy`; no timer, reauthorization or successful disconnect of a different handle clears uncertainty. Missing interpreter/library and other confirmed pre-open failures do not invent an acquired handle. Confirmed native cleanup can release ownership even after a malformed response or ordinary response timeout, with original failure diagnostics retained.

32 focused Novint server checks cover both synthetic native drivers over real HTTP/socket workers, exact audiences, pinned remote setup, mandatory aliases, filtered-principal setup, all response packets, revocation, pre-open failures, blocked startup/read and retained cleanup quarantine.12 shared resource/cleanup/admission checks and 45 affected common-workflow checks also pass. An actual Edge module worker validates authenticated browser HTTP access for both backends. A strict offline core+Node package install proves HTTP operation and concrete remote hints without optional transport/native packages or workspace links.

This completes the selected software monitoring baseline 4/4. Vendor library/driver execution, firmware, physical hardware, Linux/macOS runtime and throughput/clinical acceptance remain priority 1, last. No managed force controller, kinematics, firmware image or physical output acceptance is included. The next priority 10 target is the separate mid-air ultrasound haptics source/capability audit; it is not medical ultrasound imaging or a claim of an implemented emitter backend.

<!-- generated API reference -->

## API reference and types

For a reading, check `result.status` first. When it is `'ok'`, use the data path below. `result.raw` holds the original response. `result.receivedTimeMs` tells you when it arrived. Use the device timestamp for the measurement time when available.

On failure, inspect `status`, `operation` and the optional `code`. A failed read has no data. [Shared API types](../../../dist/api/index.d.ts)

<a name="api-1"></a>

### Activity · Host session · Node · novintFalconDevice

`health-codec-node/novint-falcon/device` · [Type declarations](../../../../health-codec-node/src/novint-falcon-device.d.ts) · [Setup example](#setup)

| Call | What you get |
| --- | --- |
| `novintFalconDevice(options)` | The driver to register as `sensor`. |
| `await health.start('sensor', {})` | The connected `device`. Catch setup errors here. |
| `device.capabilities()` | Available names in `read`, `stream`, `commands` and sign-in support in `login`, `refresh`. |
| `await device.getActivity()` | `result.data.activity` |
| `await device.getProfile()` | `result.data.profile` |
| `await device.getData(requests)` | Pass one key per reading with its options or `undefined`. Check `results` for each status if the overall status is `partial`. |
| `device.subscribe('activity', callback)` | A `Subscription`. Your callback receives the value first and the full reading second. Return `false` to finish. |
| `device.stream('activity')` | An async iterator. Use `for await` to check each reading’s status yourself. |
| `await live.stop()` | The same end report as `await live.done`. Check `reason` for `done`, `stopped`, `error`. |
| `await device.command('status')` | Check `status` before using the command’s `data`. |
| `device.api` | Driver members · `connection`, `stats` |
| `device.api.connection()` | Connection members · `metadata`, `read`, `close`, `stats` |
| `await device.disconnect()` | Close this device. Use `await health.close()` to close all registered devices. |

**Type the inputs** · In a TypeScript file, place this block below the starter’s imports.

~~~typescript
type SensorInputs = {
  options: Parameters<typeof novintFalconDevice>[0];
};
~~~

The typed function starts with `export async function runSensor({ options }: SensorInputs) {`.

**Check the results** · Paste these lines just above `// End task`. Hover over a name to see its fields. `SetupArgs` lists the arguments after `'sensor'`. `Reply` includes failures. `Readings` shows the possible fields in a group of results. Only requested readings that succeed appear there.

~~~ts
type DriverArgs = Parameters<typeof novintFalconDevice>;
type Device = typeof device;
type SetupArgs = Parameters<Device['start']>;

type ReadArgs = Parameters<Device['getActivity']>;
type Reply = Awaited<ReturnType<Device['getActivity']>>;
type ActivityData = typeof result.data.activity;
type Original = typeof result.raw;

type Readings = import('health-codec/api').HealthBatchResult<
  typeof sensor,
  | 'activity'
  | 'profile'
>['data'];

type Native = Device['api'];
type Connection = ReturnType<Native['connection']>;
type Listener = ReturnType<Device['subscribe']>;
~~~

[Back to Haptics and input devices](../README.md#haptics-and-input-devices) · [Device API](../../../docs/api/API.md) · [All guides](../../../docs/README.md)
