# Optional MANUS process gateway

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Build the selected backend](#build-the-selected-backend)
- [Common application workflow](#common-application-workflow)
- [Configuration and typed access](#configuration-and-typed-access)
- [Threading and flow](#threading-and-flow)
- [Canonical framing and limits](#canonical-framing-and-limits)
- [Loss and cleanup](#loss-and-cleanup)
- [Software proof](#software-proof)
- [Server and application hooks](#server-and-application-hooks)

</details>
<!-- end guide navigation -->

MANUS source stages1–4 are implemented:the optional C++ gateway and Node process host connect the common data/finite-command handle to the native owner, with reviewed local/remote admission, ownership, browser workflows and package boundaries. Real SDK/model/firmware/OS/license acceptance stays priority 1, last; software checks use a simulated SDK against pinned real headers.

## Build the selected backend

The separate `health-codec-manus` package ships source, not a vendor SDK or binary. Supply your authorized platform SDK/library:

```sh
cmake -S packages/health-codec-manus -B build/manus-sdk \
  -DHEALTH_CODEC_MANUS_WITH_SDK=ON \
  -DHEALTH_CODEC_MANUS_INCLUDE_DIR=/your/sdk/include \
  -DHEALTH_CODEC_MANUS_LIBRARY=/your/platform/ManusSDK-library
cmake --build build/manus-sdk --config Release
```

This builds `health_codec_manus_gateway` alongside the native libraries. Deploy the vendor runtime/dependencies where your platform loader can find them. Nothing downloads or activates an SDK, changes PATH or acquires a license automatically. The generic owner/gateway library also builds without SDK headers; the SDK binding/executable are opt-in. No Node addon or extra JSON dependency is required.

## Common application workflow

```ts
import { createHealthApi } from 'health-codec/api';
import { manusDevice } from 'health-codec/local/manus';
import { createManusProcessHost } from 'health-codec-node/manus';

const host = createManusProcessHost({
  executable: 'C:/your/build/Release/health_codec_manus_gateway.exe',
  sdk: {
    mode: 'remote',
    exclusiveSdk: true,
    endpointRawAccess: true,
    expectedSdkVersion: '3.2.1',
    host: { hostName: 'your-reported-host', ipAddress: '127.0.0.1' },
    coordinates: {
      kind: 'vuh',
      view: 3,
      up: 6,
      handedness: 2,
      unitScale: 1,
      useWorldCoordinates: true,
    },
    streams: ['landscape', 'ergonomics', 'rawDevices'],
    // Optional explicit native output policy:
    haptics: {
      exclusiveActuators: true,
      maxHoldMs: 1000,
      maxPower: 0.5,
      gloves: [
        { id: 42, familyType: 9, side: 1, dongleID: 7, netDeviceID: 5 },
      ],
    },
  },
});
const api = createHealthApi({
  hands: manusDevice({ host, expectedSdkVersion: '3.2.1' }),
});
const hands = await api
  .device('hands')
  .start({ gloves: [{ id: 42, familyType: 9, side: 1 }] });
const reading = await hands.getActivity();
const cue = await hands.command('output', {
  gloveId: 42,
  holdMs: 120,
  powers: [0.1, 0, 0, 0, 0],
});
const stopped = await hands.command('stop', { gloveId: 42 });
await api.close();
```

IDs/addresses above are placeholders; use the exact authorized discovery/setup results. The host constructor is inert. Only `open`/common `start` launches the explicit absolute executable path, with literal argv and no shell. Remote mode connects only to the pinned host; it does not discover/select a network endpoint automatically. For Integrated mode, omit `host` and require an explicit `autoUserAssignment` boolean; optional settings/log locations should be absolute host-owned paths. SDK version, coordinate choices and endpoint access remain deliberate configuration.

Core imports do not load the Node adapter or native backend. `health-codec-node/manus` uses Node built-ins and core codecs; it does not import another device, FFI runtime, SDK library, WebSocket package or browser binary. The browser cannot launch the native executable. The existing common API server/remote transport provides the authenticated HTTP/socket boundary described below.

## Configuration and typed access

`ManusNativeConfiguration` is a discriminated Remote/Integrated setup type. It includes VUH/direction coordinate forms, explicit world/local interpretation, all 11 native callback stream names, optional gesture names/raw node metadata, collector caps, callback drain budget, queue limits and the optional native haptic allowlist. Options are checked again by the native binding before SDK initialization. No raw Bluetooth/serial packet format is inferred.

The common handle uses the same [data methods](MANUS-DEVICE.md) and [finite commands](MANUS-COMMANDS.md). Its native API additionally exposes `processStats()` and `lastProcessClose`. Stats contain bounded counters/byte totals, not raw SDK diagnostics. Full native callback DTOs remain available through `.api.readNative()`; the C++ owner still supports trusted native extensions through its complete SDK `api()` table. The stock pipe deliberately exposes configured acquisition/finite controls rather than executable native extension code or automatic pairing/firmware/license writes.

Read-only users omit `sdk.haptics`; no output policy is inferred from `isHaptics`. Data-only/native-host callers may select any native callbacks; the selected common glove handle needs landscape plus at least one glove activity family. Plain optional configuration fields set to undefined are omitted from requests. Unknown/unsupported fields or malformed values do not become implicit setup choices.

## Threading and flow

The gateway has one SDK-control worker, one independent record-read lane, separate regular/stop completion lanes, and one bounded writer. The stdin receiver continues accepting stop/close while a sensor read waits. SDK callbacks copy their transient/indexed records on their original threads; application serialization/pipe writes do not run there. Native finite deadlines use the existing owner's condition variable and continue when JavaScript callbacks pause. There is no periodic data/control poll.

Ordinary requests and reserved stops each have32 pending slots in both the Node bridge and native dispatcher. Stop never consumes an ordinary slot; close has a terminal lane. One source read is permitted at a time. Native uint64 intents pass unchanged into the ingress ledger, so reordered old output cannot start after a newer stop and an old stop cannot cancel a newer cue. Duplicate latest stop intents reuse the native result.

The shared `createHealthApi` coordinator has separate ordinary and explicitly declared reserved-command lanes, each bounded by `maxConcurrent` (default 4, max 32). MANUS declares only `stop` as reserved. Ordinary reads/streams cannot consume its control slots; authorization, cancellation and deadlines still apply. Cancellation/deadline does not release a slot until the actual source promise settles. The compiled gateway proof runs a common stop while the ordinary coordinator is full. Saturating the reserved lane itself returns `busy`; native finite expiry and terminal close remain independent.

The HTTP client, socket client, socket listener and framework-neutral service each use the shared `HealthRpcAdmission` policy. They learn reserved command names from the authenticated listing; the service reads its trusted acquisition worker's filtered capabilities. Only the explicit remote command allowlist is advertised. No network request can declare itself reserved. Ordinary and reserved RPC lanes each have four slots by default; the service's `maxPending` sets its own1..32 bound. Disconnect uses the reserved lane, while terminal close remains independent of both. Authorization/session/device checks still run before dispatch and again before egress.

The compiled-gateway tests fill all four remote ordinary slots and confirm a MANUS stop through HTTP and sockets. Separate tests fill all four reserved slots, confirm that ordinary work remains available, and close the session without waiting for stalled commands. Extra work gets `busy`; there is no hidden queue. Socket outbound buffering also remains bounded:ordinary requests permit64 KiB already buffered, reserved128 KiB, terminal196 KiB, plus the single bounded frame being sent. This is admission under request pressure, not a guarantee of network bandwidth, priority over previously written bytes, or preemption of a blocked SDK.

Replies are correlated by increasing request IDs and may arrive out of order. A native terminal failure waits for queued method results, including an unconfirmed stop, to be enqueued before its cleanup event. Closing explicitly cancels pending callers and discards their late responses; their native work still receives terminal cleanup. A reported unconfirmed stop/quarantine is not rewritten into clean cleanup.

## Canonical framing and limits

The private inherited pipe uses the existing four-byte little-endian length prefix and `health-codec/rpc/wire` version 1 envelope. There is no new earlier/native wire format. Native stdout is reserved for this pipe; SDK stdout is redirected to stderr before initialization. The parent drains stderr and retains only its byte count. Explicit SDK log callbacks still carry their original byte data when selected.

Requests use a bounded object/array/scalar/unsigned-bigint subset of canonical wire. Unsupported map/date/buffer nodes, cycles, duplicate JSON/object keys, invalid references, invalid Unicode, uint64 overflow, truncated frames and oversized input reject before unsafe request data reaches the SDK. The parser is independent C++ source and adds no third-party runtime. It is a request decoder, not a proprietary SDK ABI/packet decoder.

| Boundary | Limit |
| --- | --- |
| Request wire | 1 MiB, 4096 graph nodes, depth 32 |
| Response wire | Default 8 MiB; explicit `maxFrameBytes`128 KiB..64 MiB |
| Native writer backlog | 64 regular frames plus one reserved terminal frame; logical byte cap max 32 MiB or twice the chosen response limit, plus terminal reserve |
| Parent outbound backlog | 2 MiB ordinary plus 64 KiB reserved control allowance |
| Native record queue/collectors | Independent configured bounds from the native owner |
| Response waits | `requestTimeoutMs`, default 30s, max 5min |
| Process cleanup wait | `closeTimeoutMs`, default 5s, max 30s |

Logical caps do not measure total heap/SDK allocation. Parent record validation permits the canonical maximum 16 MiB snapshot; the common handle's own default 4 MiB snapshot cap remains separately adjustable. Increasing transport limits does not silently increase source/consumer budgets. Capacity failures are visible; no frame is truncated/coalesced to appear valid.

## Loss and cleanup

Pipe EOF, malformed input, SDK/source failure and explicit close initiate the same native owner cleanup. Owned zeros are attempted before callback draining; shutdown still waits for the native callback contract. A native closure receipt remains separate from process exit. If cleanup stalls, the parent terminates only its child after the configured budget; that is not proof of a physical stop or successful native shutdown.

Missing executables, bad framing, missing receipts, forced termination or failure to observe exit remain unconfirmed. The host never manufactures a native receipt from process termination. `lastProcessClose` retains any actual native receipt alongside `terminated`, `forced`, `processExited` and stderr byte count. A genuine native `forced:true`/quarantined receipt remains visible through the common close result. Physical confirmation stays `not-reported`.

The Node ownership registry retains a started host until native cleanup has passed the MANUS receipt decoder and reported `forced:false`. Process exit alone does not remove it. Malformed clean-looking receipts, forced cleanup and missing receipts continue to fail repeated `closeOwnedNativeSessions()` attempts; recovery requires the application's external ownership/reset process. A process that never spawned can be removed without claiming native initialization.

Native SDK calls can block without safe preemption. The child/process budget limits application waiting, not hardware activity or a certified real-time deadline. A different process/wrapper is not recovery evidence after uncertain output; retain the application's external recovery/ownership gate. Separate local/LAN applications must add their own authenticated sharing/permission boundary rather than expose this private pipe as an unauthenticated listener.

## Software proof

Gateway checks use the actual compiled C++ gateway, SDK binding, worker and canonical codecs with fake SDK function dispatch against pinned real headers. They cover common data/commands, blocked reads and reserved stops, finite expiry, Remote/Integrated setup, intent reorder/retry, unconfirmed-stop delivery, stdout isolation, EOF cleanup, malformed/capacity inputs, session mismatches and missing/hung processes. Offline tarballs run the same flow in direct Node and a real module worker without optional backends or workspace links. No vendor binary is linked/executed and no physical device/output is used.

## Server and application hooks

The typed [MANUS server module](../../../health-codec-node/examples/manus-server-devices.mjs) pins the executable, SDK configuration, glove selection and command allowlist in trusted host code. It leases the whole Remote IPv4 endpoint (or the local Integrated SDK context), because selected glove reads retain endpoint-wide native raw data. Remote `start` input cannot replace that configuration. Leave `commands` empty to deny remote output; an allowlist alone never creates a native haptics policy.

```js
import { startHealthDemoWorker } from 'health-codec-node/server';
import { connectHealthServer } from 'health-codec/api/remote';
import { manusServerModule } from './manus-server-devices.mjs';

// hostOptions and selection are the same explicit configuration used locally above.
const server = await startHealthDemoWorker({
  ...manusServerModule({
    host: hostOptions,
    selection,
    commands: ['stop'],
  }),
  ownerId: 'owner',
  deviceIds: ['hands'],
  sockets: false,
  cleanupTimeoutMs: 7000, // Above the configured native/process cleanup budget.
});
const client = await connectHealthServer(server.url, {
  token: server.token,
});

const hands = await client.start('hands');
const reading = await hands.getActivity();
await client.close();
const cleanup = await server.close(); // Inspect cleanup.forced.
```

Copy the adjacent `.d.mts` declaration with the example for host configuration hints. TypeScript clients can use `connectHealthServer<ManusServerDefinitions>` from that declaration for concrete ergonomics/raw-device/gesture fields and native command receipts. Remote handles omit `.api`. The example's disconnect wrapper checks the preserved native receipt before allowing the service to release its resource lease. An unconfirmed stop remains returned as data; subsequent cleanup retains the service quarantine even after the acquisition worker is destroyed.

For an existing HTTP/socket framework, use `createHealthService({ ...manusServerModule(config), authorize })` and the existing request/response adapters. Authorization must supply subject, target user and allowed device IDs; the service rechecks it before response egress. `exposeHealthDevice` also supports awaited `onReading` and `mapRead` hooks when adapting this trusted module for application storage or business logic. No database or persistence is selected automatically.

The focused server checks exercise real loopback HTTP and framework-neutral RPC with the compiled simulated-SDK gateway, default-denied commands, exact uint64/signed-zero data, session exclusion, confirmed lease release and persistent uncertain-stop quarantine. The browser proof runs common data and commands in a real Edge module worker with a simulated host; it does not launch the native gateway from the browser.
