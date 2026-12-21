# Senso server and ownership

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal loopback demo](#minimal-loopback-demo)
- [Account,metadata and output admission](#accountmetadata-and-output-admission)
- [Ownership and cleanup](#ownership-and-cleanup)
- [Custom application pipelines](#custom-application-pipelines)
- [Verification and remaining gates](#verification-and-remaining-gates)

</details>
<!-- end guide navigation -->

![Senso](../../assets/icons/senso.svg)

The selected Senso software baseline is **4/4 stages complete**. `health-codec-node/senso/server` adds an independent host-pinned registry to the existing request/response service and optional HTTP/socket workers. It reuses the canonical [`sensoDevice`](SENSO-DEVICE.md) and its selected acquisition worker; there is no second device implementation or backend. Direct BLE, DK3 finite timing/stop and physical model/firmware/runtime acceptance remain separate gates.

## Minimal loopback demo

```js
import { sensoServerModule } from 'health-codec-node/senso/server';
import { startHealthDemoWorker } from 'health-codec-node/server';
import { connectHealthServer } from 'health-codec/api/remote';

const registry = sensoServerModule({
  device: {
    protocol: 'driver',
    transport: 'tcp',
    remote,
    selection,
    output: { maxDurationMs: 500, maxStrength: 3, maxSourceAgeMs: 1000 },
  },
  audience: [{ subject: 'owner', targetUserId: 'owner', output: true }],
});
const host = await startHealthDemoWorker({
  ...registry,
  ownerId: 'owner',
  deviceIds: ['glove'],
  sockets: false,
});
const client = await connectHealthServer(host.url, { token: host.token });

try {
  const glove = await client.start('glove');
  const sample = await glove.getActivity();
  await glove.command('vibrate', {
    motor: 'index',
    durationMs: 150,
    strength: 2,
  });
  await glove.command('stopVibration');
} finally {
  await client.close();
  await host.close();
}
```

Supply the actual trusted peer and MAC/hand selection described in the [connection guide](../../../health-codec-node/src/integrations/senso/README.md). `sensoServerModule` validates/snapshots its configuration but opens nothing. Setup begins the already configured vendor feed only when requested; it does not install or launch vendor software. The single-owner demo uses loopback and a generated token. Its `ownerId` is both subject and target; the audience pair must match. For DK3 UDP, use the same explicit bind/keepalive options as the native connection and omit output policy/permission.

[`examples/senso-server.mjs`](../../../health-codec-node/examples/senso-server.mjs) accepts a trusted JSON registry file and owner ID:

```text
node examples/senso-server.mjs /absolute/trusted-senso-server.json owner-id
```

It prints the local URL/token once. `--sockets` explicitly selects the optional WebSocket backend; HTTP does not install/import it. The CLI accepts files up to 64 KiB and sends no data until a client starts/reads. SIGINT/SIGTERM await owned cleanup and mark forced cleanup as failure. The registry module and demo load no other device backend or SDK.

## Account,metadata and output admission

`audience` contains1..64 exact `subject`+`targetUserId` pairs with no duplicates. These are matched against authenticated service context **before native acquisition**. The server's host `authorize()` still runs before each operation and before response egress; registry labels are not authentication. For a shared/LAN service, use your existing authorization and transport deployment:

```js
import { createHealthService } from 'health-codec-node/server';

const service = createHealthService({
  ...registry,
  authorize: async (auth) => {
    const account = await authenticateAndAuthorize(auth);
    return (
      account && {
        subject: account.subject,
        targetUserId: account.target,
        deviceIds: ['glove'],
      }
    );
  },
});
// Your HTTP/socket/request handler can forward service.request(auth,sessionId,command).
```

| Host configuration | Session result |
| --- | --- |
| `device` | Canonical native/common options, without `source`, `signal` or executable `onObservation` |
| `audience` matching pair | Admits that subject reading that target; no wildcard or inferred sharing |
| `device.endpointMetadata:true` **and** audience `endpointMetadata:true` | Explicit whole-endpoint unknown packets, retaining `endpoint-metadata` scope |
| Metadata permission absent/false | Unknown packets excluded even when the host allows them for another audience; known foreign MACs always filter |
| Driver `device.output` **and** audience `output:true` | Exposes finite `vibrate` and reserved `stopVibration` within pinned host caps |
| Output permission absent/false | Native connection has no output policy; remote commands expose only reserved status |

A permission true without its corresponding host option rejects configuration. DK3 cannot accept the driver output policy. The registry accepts only JSON data:unknown fields, accessors, custom prototypes, duplicate audiences, invalid limits, source injection and executable callbacks reject. Configuration is bounded to 64 KiB/4096 wire nodes/depth 16. Later edits to caller objects do not retarget the snapshot.

Client setup payloads are never mapped to native options. They cannot change endpoint, MAC/hand/version, source labels, queue bounds, control caps or metadata permission. Runtime `source` comes from `context.source('glove','native')`:the authorized target, server session ID and `glove` registration key. Native `.api`, query/control encoders and executable module paths remain host-only. Authorized responses preserve original raw bytes, negative zero, unknown fields, string clocks and decode-monotonic bigint; no stored sharing/upload is started implicitly.

## Ownership and cleanup

Pass all returned `moduleUrl`, `resourceKeys` and `cleanupTimeoutMs` fields to the service. The default resource key uses canonical transport, normalized unicast peer/port and selected MAC. IPv4-mapped address and MAC-case aliases produce the same key. Supply the same optional `resourceId` to registrations that reach one glove through different endpoints/transports. Resource ownership applies across subjects/targets within one service, from setup until clean disconnect/session close. Multiple services/processes require host supervision; these keys do not authenticate physical hardware or create an OS-global lock.

Cleanup grace includes native close time, two output stop bounds when configured, and 3s of worker/termination slack. The existing native owner requires socket close, observed worker exit and a matching terminal output receipt. Reserved status/own-stop cross pending ordinary reads. Close/disconnect attempts zero for the owned finger before socket teardown. A clean disconnect releases the service lease for the next admitted actor.

Startup can acquire resources without returning a common handle. Its original forced close receipt is retained through the canonical pull engine. Failed startup and disconnect keep the service resource quarantined when output/native cleanup is uncertain. Terminating the acquisition/session worker or opening another account cannot erase that reservation. Service close reports `forced:true` if cleanup was ever unconfirmed. No timeout or later local write is treated as physical stop acknowledgement. Recovery requires host-level investigation before replacing the service; there is no automatic reopen/reset command.

## Custom application pipelines

For callbacks/business logic, use the existing `exposeHealthDevice` registration hooks in a trusted local module. A custom factory can load the pinned registry URL once, call its `createDevices(context)`, then attach an awaited `onReading(reading,context)` hook to an entry. Keep the returned command allowlist and host resource/cleanup options intact when substituting that custom module URL. This supports existing HTTP/socket servers, storage or app pipelines without serializing executable callbacks or accepting code in a remote request. Common read projection and native acquisition remain unchanged.

## Verification and remaining gates

79 focused Senso checks pass:13 final server cases plus 66 acquisition/control/common regressions. They use actual TCP/UDP and authenticated HTTP/socket workers, per-audience metadata/output checks, raw data/clocks, revocation before egress, pinned setup/caps, resource conflicts and clean release. Test-only fault workers prove startup/disconnect uncertainty keeps the service lease after native exit. Strict source-specific/server declarations and offline core+Node tarballs repeat HTTP driver-TCP and DK3-UDP workflows without optional peers or unrelated radio imports.

These are synthetic peers, not Senso runtime/hardware acceptance. The earlier bounded core codec/browser-worker/source-reference proofs remain recorded. Direct BLE still needs corrected UUID/binding/scaling contracts; DK3 effect IDs still need verified finite timing/stop semantics. The pure source toolbox remains available without dispatching those effects. Physical acceptance remains priority 1, last. Next:parent review of the approved wearable integrations.
