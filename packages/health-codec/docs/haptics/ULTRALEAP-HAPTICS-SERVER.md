# Ultraleap HDK-REC192 server monitoring

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

`ultraleapHapticsServerModule` registers one host-selected HDK-REC192 with the shared authenticated HTTP or WebSocket service. The registry pins SDK 4.1.1 for Windows x64, the interpreter and library paths, device identity, and read limits. Python and the vendor SDK remain host-supplied. An explicit SDK mock selection is also supported. STRATOS Explore and Inspire require separate SDK 2 access.

```js
import { ultraleapHapticsServerModule } from 'health-codec-node/ultraleap-haptics/server';
import { startHealthDemoWorker } from 'health-codec-node/server';
import { connectHealthServer } from 'health-codec/api/remote';

const ascii = (value) => new TextEncoder().encode(value);
const registry = ultraleapHapticsServerModule({
  resourceId: 'lab-hdk-1',
  audience: [{ subject: 'owner', targetUserId: 'owner' }],
  device: {
    pythonExecutable: 'C:/Python311/python.exe',
    libraryPath: 'C:/approved-sdk/ulhaptics.dll',
    profile: 'ultraleap-haptics-4.1.1-windows-x64-hdk-rec192',
    selection: {
      kind: 'device',
      candidateIndex: 0,
      identifier: ascii('EXACT SDK IDENTIFIER'),
      modelName: ascii('HDK-REC192'),
      serialNumber: ascii('YOUR SERIAL'),
    },
    mode: 'nonemitting-monitor',
    historyMode: 'peek',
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
  const board = await client.start('device');
  const reading = await board.getActivity();
  if (reading.status === 'ok')
    console.log(reading.data.activity.points, reading.raw.reading.raw);
  console.log(await board.getProfile());
  console.log(await board.command('status'));
  await board.disconnect();
} finally {
  try {
    await client?.close();
  } finally {
    await host.close();
  }
}
```

Use exact SDK bytes for identity fields. The demo binds to loopback and issues an ephemeral token. For a host application, pass the registry and your `authorize` function to `createHealthService`. The HTTP handler and socket transport share the same typed request protocol. Use `UltraleapHapticsServerDefinitions` as the type parameter to `connectHealthServer`. HTTP uses Node's built-in transport. WebSocket hosts supply the optional `ws` package and enable sockets explicitly. [Shared server guide](../api/SERVER.md)

## Reads and resource ownership

`getActivity()` and `stream('activity')` each use bounded peek reads. The response retains empty batches, repeated points, native time, packed bytes and the original requested and written counts. `getProfile()` and `command('status')` read cached metadata and lifecycle counters. Status is the sole remote command. Local applications can use explicit consume and history management through the separate device entry. [Common device guide](ULTRALEAP-HAPTICS-DEVICE.md)

An exact authenticated subject and target pair must match the registry audience, and the host grant must allow the device. The service checks authorization at dispatch and again before returning data. Revocation closes the session and suppresses a pending response.

Give all aliases of one device the same host-defined `resourceId` within a service. The registry URL carries a mandatory reservation key derived from that ID. The service reads this key even when the caller omits the returned map. Conflicting overrides or registry metadata changes fail validation. The reservation applies across the service's session workers.

The owner separately reports SDK inactivity, handle and context cleanup, and actual process exit. A failed or unconfirmed cleanup retains a service-local quarantine after exit. Further setup attempts for that resource receive `busy`. Physical stop acceptance remains a hardware verification item.

## Output contract review

The pinned SDK 4.1.1 headers describe start and stop success as successful instruction delivery. They expose a separate SDK emission-state query. Reset changes sensation parameters as well as stopping emission. Some effect repeat counts allow indefinite repetition. These contracts leave finite completion, acoustic output and physical stop unverified. The server route therefore exposes monitoring only, with managed emission and physical acceptance tracked separately. [Pinned source and file hashes](../../src/integrations/ultraleap-haptics/source.json)

The focused checks use a compiled synthetic SDK. They cover actual HTTP and WebSocket workers, a 4,096-point HTTP batch, authorization revocation, resource contention and failed cleanup. The isolated package proof exercises HTTP with strict TypeScript declarations. Vendor DLL and physical device acceptance remain pending.
