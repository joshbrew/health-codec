# Novint Falcon selected monitoring4/4

<!-- generated overview -->

[Driver directory](../README.md#haptics-and-input-devices) · [Guide](../../../NOVINT-FALCON-SERVER.md) · [Manifest](integration.json) · [Backend setup](../../../BACKENDS.md)

**Selected FTD2XX/libusb monitoring and worker HTTP/socket**

Reference formatter, synthetic native driver and browser/package proofs. Firmware, real driver/platform and output acceptance pending.

[Device setup](../../../DEVICE-ACCESS.md) · [Callbacks and recording for stream routes](../../../RECORDING.md)

~~~js
import { novintFalconDevice } from "health-codec-node/novint-falcon/device"
~~~

<!-- end overview -->

Owned protocol folder. [integration.json](integration.json) lists source and protocol pointers. See [setup,packet types,source discrepancies and native plan](../../../NOVINT-FALCON.md).

`codec.ts` owns the independent16-byte response decoder,fragment parser,pure command representation and single-packet FTDI status boundary. `contract.ts` contains pinned source facts and operation effects;it is not a C++ ABI binding. `source.json` records upstream file/archive hashes. `NOTICE` records attribution and external dependency boundaries. Public entry:`health-codec/local/novint-falcon`.

Stage1/4 is SDK/driver/firmware/thread/device independent. The separately selected [Windows native owner](../../../../health-codec-node/NOVINT-FALCON.md) implements explicit zero-command monitoring with preloaded firmware. The same explicit factory also selects the libusb owner with raw USB status/serial descriptor types. Native stage2/4 and common handles3/4 are implemented;authenticated server review is complete for selected monitoring4/4. No firmware image or arbitrary writer is shipped.

The canonical [common device handle3/4](../../../NOVINT-FALCON-DEVICE.md) adds pinned setup,typed activity/profile,streams and awaited observation callbacks through `health-codec-node/novint-falcon/device`. Registering it is inert;native tools and packet forms remain backend-specific. Authenticated server ownership is implemented through the separate /server entry.

The [selected monitoring baseline4/4](../../../NOVINT-FALCON-SERVER.md) now includes `health-codec-node/novint-falcon/server`:authenticated HTTP/socket workers,pinned setup,exact audience,mandatory resource aliases and retained cleanup quarantine.

<!-- generated driver guide -->

## Novint Falcon selected monitoring4/4

The selected software monitoring baseline now includes pinned packet tools,optional native FTD2XX/libusb owners,typed common handles and authenticated server ownership. These are monitoring routes with explicit fixed-zero device exchanges. Managed actuation,kinematics,firmware loading and physical/vendor-library acceptance are separate. No physical stop acknowledgement is inferred.

`health-codec-node/novint-falcon/server` exports `novintFalconServerModule`. It builds an inert data-only registry for the existing HTTP/socket service. Only the selected device/backend is registered. Native libraries,drivers,Python and firmware remain explicit external requirements; the library installs none automatically. HTTP uses Node's built-in transport; sockets load the optional `ws` backend only when explicitly enabled.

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

The demo binds loopback only and issues an ephemeral runtime token; it does not persist credentials or start acquiring on construction. For a deployed HTTP application use `createHealthService({...registry, authorize})` and `createHealthRequestHandler(service)`, supplying your application's authenticated `{subject, targetUserId, deviceIds}` grant. The framework-neutral `service.request()` returns an encoded response for other request/response or socket servers. See [the shared server guide](../../../SERVER.md) for authorization,business hooks,transport limits and custom registries.

For sockets, explicitly set `sockets: true`, install the optional backend in the host application,and use `healthSocketTransport(socketUrl,{token})` with `connectHealthServer`. The device API and canonical health-wire data remain the same. A browser requires only the core remote client,not Python,USB access or a native library.

## Selected setup and typed results

The host may instead choose `backend: 'libusb-1.0'` with the explicit library path and physical-path/LANGID/raw-serial selection from the [native guide](../../../../health-codec-node/NOVINT-FALCON.md). The [common guide](../../../NOVINT-FALCON-DEVICE.md) documents every activity/profile/callback field. The registry pins backend,paths,identity,preloaded-firmware assertion,zero-command mode and transfer/lifecycle limits. Remote setup data cannot change them or introduce a callback,module loader,firmware uploader or writer.

Use `connectHealthServer<NovintFalconServerDefinitions<'libusb-1.0'>>(url,{token})` in TypeScript,importing that type from `health-codec-node/novint-falcon/server`. It is a type-only import;the browser runtime still uses only `health-codec/api/remote`. Choose `'ftd2xx-windows-x64'` for D2XX-specific hints. Backend-specific profile,raw packets and cleanup hints survive the remote handle;the local native `.api` does not cross RPC.

Remote reads advertise activity/profile and activity streaming. Each activity request performs one explicit native zero-command exchange and preserves every decoded packet and its original native response. D2XX retains read chunks;libusb retains each transfer,FTDI status prefix,payload and signed transfer status. The mandatory startup exchange stays in profile,without replay,extra acquisition or fabricated sample clocks. Encoder counts,button/homing bits and opaque raw bytes are not converted into measured force,Cartesian position or timestamped events. Unsupported getters remain unsupported.

`status` is the only exposed common command. It reports counters,lifecycle,pinned selection,native statistics and the last cleanup snapshot without native polling. It retains the server's reserved status lane;terminal close remains independent. Output commands,native methods,arbitrary reads and library paths cannot be called through the command channel. Native startup/read/cleanup diagnostics remain available as declared typed data,without uncontrolled native exception text.

## Authentication and physical ownership

The registry requires1..64 unique exact `{subject,targetUserId}` audience pairs. Both the host authorization grant's device allowlist and the registry audience must permit registration. A serial number,resource ID or matching subject alone is not patient attribution,sharing permission or consent. The application owns those relationships. A filtered principal receives no device and cannot reserve one by trying unauthorized setup.

`resourceId` is a required stable host-defined identity for one physical Falcon. Reuse it across USB/FTDI,native paths,addresses and serial aliases for that same device. It is not automatically derived by pretending USB UTF-16 descriptors and D2XX serial bytes are the same representation. The service uses `novint-falcon:resource:` plus SHA256 of the exact ID as its reservation key. Changing a patient/audience does not create a second physical device.

The trusted registry URL carries this mandatory alias in canonical health-wire metadata. `createHealthService` supplies it even if the caller omits the returned `resourceKeys` map;a conflicting override rejects before any worker starts. The Novint registry also verifies the annotation against its pinned configuration,so removing/changing it cannot silently disable reservation and still start native setup. The map is privately snapshotted and cannot be retargeted by later caller mutation.

Custom host registries can use the shared `withRequiredHealthResources(moduleUrl,{device: key})` helper. It returns a new annotated local module URL without loading code. Use `exposeHealthDevice` in that trusted module to add awaited `onReading` business hooks or validated request mappings;the host module should verify its annotation against its own configuration. The built-in Novint registry intentionally accepts data only. None of these registry URLs or annotations are accepted from network request data.

Reservations span authenticated session workers from setup until confirmed disconnect/session cleanup. They are service-local,not distributed or OS-wide hardware locks. Native driver/interface ownership remains necessary. Do not create several independent service instances for one physical device and assume their in-memory reservations are shared.

Authorization is checked before dispatch and again before data leaves the service. Revocation or a changed subject/target/device grant blocks pending egress and closes the session. Restoring authorization does not clear a retained cleanup quarantine. Request and stream credits remain bounded; paused consumers do not cause native prefetch or an adapter heartbeat. The native idle lease still applies.

## Cleanup and completion boundary

The host awaits actual native process exit and the declared backend receipts. Successful D2XX cleanup requires the checked driver close and fixed-zero-write result. libusb separately records interface release,return from void close/context-exit and fixed-zero-write completion. `nativeCloseAcknowledged: false` for libusb and `physicalStopAcknowledged: false` for both remain explicit. A completed zero write is not a physical motor-stop acknowledgement.

Blocked startup/read/close,failed zero output,failed interface/driver close or unconfirmed worker shutdown retains resource quarantine after child exit. Another session receives `busy`;no timer,reauthorization or successful disconnect of a different handle clears uncertainty. Missing interpreter/library and other confirmed pre-open failures do not invent an acquired handle. Confirmed native cleanup can release ownership even after a malformed response or ordinary response timeout,with original failure diagnostics retained.

32 focused Novint server checks cover both synthetic native drivers over real HTTP/socket workers,exact audiences,pinned remote setup,mandatory aliases,filtered-principal setup,all response packets,revocation,pre-open failures,blocked startup/read and retained cleanup quarantine.12 shared resource/cleanup/admission checks and45 affected common-workflow checks also pass. An actual Edge module worker validates authenticated browser HTTP access for both backends. A strict offline core+Node package install proves HTTP operation and concrete remote hints without optional transport/native packages or workspace links.

This completes the selected software monitoring baseline4/4. Vendor library/driver execution,firmware,physical hardware,Linux/macOS runtime and throughput/clinical acceptance remain priority1,last. No managed force controller,kinematics,firmware image or physical output acceptance is included. The next priority10 target is the separate mid-air ultrasound haptics source/capability audit;it is not medical ultrasound imaging or a claim of an implemented emitter backend.
