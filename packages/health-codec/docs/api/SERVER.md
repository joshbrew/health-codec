# Device server and remote handles

Register the devices you support once. Each registration owns its setup, credentials and native workflow. Browser, desktop and backend callers then use `device(id)`, `start(id)`, `getSleep()`, `getPpg()`, `getData()` and `stream(metric)` through the same vocabulary as the local API. Native output shapes and unsupported metrics remain source-specific.

The optional `health-codec-node/server` module supplies a demo server, a worker-hosted variant, and HTTP/socket adapters for existing servers. The browser client is dependency-free `health-codec/api/remote`. Imports do not open devices, discover LAN streams or begin polling.

## Run the included demo

Build the main package, install the optional Node package, then run:

```sh
node packages/health-codec-node/examples/server.mjs
```

It prints a loopback address and an ephemeral token. The included synthetic `demo` needs no SDK or account. Add/remove devices in [`server-devices.mjs`](../../../health-codec-node/examples/server-devices.mjs). An optional BrainFlow synthetic board appears when `HEALTH_CODEC_BRAINFLOW_LIBRARY` names an absolute BoardController library. An LSL inlet appears when both `HEALTH_CODEC_LSL_LIBRARY` and `HEALTH_CODEC_LSL_UID` select an installed library and an exact discovered stream UID. Missing configuration omits those registrations; it does not fabricate data.

For the task-manager connection panel, set `HEALTH_CODEC_DEMO_OWNER` to the active profile's `user_pid` and `HEALTH_CODEC_DEMO_ORIGIN` to the exact app origin (default `http://127.0.0.1:4174`). The printed port is allocated dynamically; paste its complete address. The default owner `demo-owner` intentionally does not match a task-manager profile. Tokens remain in memory and are not URL parameters or package assets.

```js
import { connectHealthServer } from 'health-codec/api/remote';

const health = await connectHealthServer(url, { token });

const device = await health.start('demo');
const reading = await device.getHeartRate();
await health.close();
```

The demo defaults to HTTP only, with no socket dependency. To enable persistent WebSocket streaming, explicitly install `ws@8.22.0` in the host project and pass `sockets: true` to `startHealthDemoServer` / `startHealthDemoWorker`. The included CLI example accepts `HEALTH_CODEC_DEMO_SOCKETS=1`. Then use `healthSocketTransport(socketUrl, {token})`; its URL is the HTTP address with `ws:`/`wss:` and `/socket` appended. HTTP streaming remains available through successive consumer-controlled requests. See [backend installation boundaries](../start/BACKENDS.md). Setup is still explicit:

```js
const device = await health.start('board');

try {
  for await (const reading of device.stream('eeg')) {
    await consume(reading); // The next batch is requested only after this finishes.
    if (finished) break;
  }
} finally {
  await health.close();
}
```

`start()` uses one host request and reuses an already ready device. Both local and remote startup challenges throw `HealthStartError`, carrying `result` and `action` with `code:'workflow'`; `device.setup()` instead returns `{status:'action-required', action}`. `beginLogin`, `completeLogin` and `refreshToken` use the same handle when the host explicitly maps those controls. Setup readiness never includes the native session, client object or credentials. Source failures retain the common explicit failure statuses. Transport/policy failures throw a sanitized `HealthRpcError` code.

## Host registration: a few lines per device

Create a trusted local ESM module exporting `createDevices(context)`:

```js
import { brainFlowDevice, lslDevice } from 'health-codec-node/api';
import { exposeHealthDevice } from 'health-codec-node/server';

export function createDevices(context) {
  return {
    board: exposeHealthDevice(brainFlowDevice({ eeg: { preset: 0 } }), {
      libraryPath: process.env.BOARD_CONTROLLER_PATH,
      boardId: -1, // Official synthetic board. Select a real board explicitly.
      source: context.source('selected-board', 'brainflow'),
    }),
    markers: exposeHealthDevice(lslDevice(['events']), {
      libraryPath: process.env.LIBLSL_PATH,
      selector: { property: 'uid', value: process.env.SELECTED_LSL_UID },
      source: context.source('selected-inlet', 'lsl'),
    }),
  };
}
```

The object key selects the public handle; `context.subject` is the authenticated principal and `context.targetUserId` is its host-authorized data owner. They are distinct concepts. `context.source()` supplies immutable source attribution. It does not grant consent or prove that a physical device belongs to a patient.

Start an isolated HTTP host (add `sockets: true` after installing `ws` for the socket route):

```js
import { startHealthDemoWorker } from 'health-codec-node/server';

const server = await startHealthDemoWorker({
  moduleUrl: new URL('./devices.mjs', import.meta.url),
  deviceIds: ['board', 'markers'],
  ownerId: authorizedOwner,
  allowedOrigins: ['https://your-app.example'],
  resourceKeys: {
    board: 'physical-board-1',
    markers: 'selected-lsl-inlet',
  },
});
// Give server.url/server.token to this consenting local client securely.
const result = await server.close(); // {forced:false} confirms cooperative host shutdown.
```

`startHealthDemoServer` provides the same loopback demo in the caller's thread; device work still runs in separate workers. `startHealthDemoWorker` also moves HTTP/socket coordination off the caller thread. Its `stats()` is asynchronous; the caller-thread variant exposes `service.stats()`.

Different registrations for the same physical hardware must share a `resourceKeys` value. A resource is leased from setup until confirmed disconnect/session cleanup. An unresponsive worker is terminated; unconfirmed cleanup retains its resource quarantine without a timer-based release. Inspect `service.stats().quarantinedResources` and recover the actual device/native owner before intentionally replacing a service. Worker cleanup also checks shared haptic leases, including failed setup without a returned connection. This is process-local coordination, not a distributed lock across separate server instances. Device-specific native SDK exclusivity still applies.

## Business logic and provider workflows

`exposeHealthDevice` preserves the device's exact setup type and accepts optional hooks:

```js
return {
  ring: exposeHealthDevice(configuredRingDevice, undefined, {
    mapControl: async (operation, input, context) => {
      // Validate operation/input and resolve this owner's secrets in your host.
      return resolveLoginOrRefresh(operation, input, context.targetUserId);
    },
    mapRead: (metric, input) => providerQuery(metric, input),
    onReading: async (reading, context) => {
      // Explicit optional sink: apply consent, retention and idempotency here.
      await yourPipeline(context.targetUserId, reading);
    },
  }),
};
```

Without `mapControl`, remote setup uses only configured `setup`; other controls are forbidden. With the hook, it maps **every** control, including setup. No network request can implicitly override SDK paths, serial endpoints, board IDs or credentials. `mapRead` receives the requested metric and request for reads, batch members and stream opening. It can translate the app's optional `{date:'YYYY-MM-DD'}` into a provider's specific window/calendar query, enforce limits, or select a host-owned pipeline. Without it, the exact native query passes through unchanged.

`onReading` runs inside the device worker for each successful read, batch member and demanded stream item. It is awaited and covered by the request deadline. It performs no persistence by default. A network retry is not exactly-once delivery: use source IDs/cursors and your own durable deduplication when writing records. Authorization is checked before a request and again before network egress; a hook that persists data must enforce its own current consent policy. An already committed external side effect cannot be rolled back by the network response check.

Existing cloud clients, account polling/storage workers, file readers and local bridges can all be registered through the [common facade](API.md). This server does not invent new vendor endpoints or schedule polling merely because a client connected. Use the existing [cloud coordinator](CLOUD.md) for authorized polling, cursors, token rotation and provider-specific quotas. Browser-only Bluetooth/serial choosers belong in browser handles, not a headless Node registration; use a native/Capacitor or local gateway implementation for host-owned hardware.

## Mount in an existing HTTP or socket server

```js
import {
  createHealthService,
  createHealthRequestHandler,
  attachHealthSockets,
} from 'health-codec-node/server';

const service = createHealthService({
  moduleUrl: new URL('./devices.mjs', import.meta.url),
  authorize: async ({ token, transport }) => {
    const principal = await yourAuthentication(token, transport);
    return (
      principal && {
        subject: principal.id,
        targetUserId: principal.authorizedOwner,
        deviceIds: principal.allowedDeviceIds,
      }
    );
  },
  resourceKeys: { board: 'physical-board-1' },
});
const handle = createHealthRequestHandler(service, {
  allowedOrigins: ['https://your-app.example'],
});
httpServer.on('request', async (req, res) => {
  if (!(await handle(req, res))) yourOtherRoutes(req, res);
});
const sockets = attachHealthSockets(httpServer, service, {
  allowedOrigins: ['https://your-app.example'],
  allowedHosts: ['your-api.example'],
});
// During host shutdown:
await sockets.close();
await service.close();
```

The default HTTP route is POST `/health-codec`; `/health-codec/socket` is available only when explicitly enabled. HTTP uses a bearer header and the returned `Health-Codec-Session` header. CORS allows only configured origins, exposes that session header and supports preflight. Cookies are not authentication. Sockets authenticate in their first `list` frame; tokens never appear in URL/subprotocol strings. Configure your server's body/header timeouts, connection limits, trusted hosts and TLS/reverse proxy. Shared/LAN hosting should mount these adapters behind your own HTTPS/WSS and authorization; the supplied demo binds only `127.0.0.1`.

For another framework/protocol, call:

```js
const response = await service.request(
  { token, transport: 'your-router' },
  sessionId,
  { operation: 'read', deviceId: 'board', metric: 'eeg', request: query },
  { signal: requestAbortSignal },
);
send(response.bytes); // health-codec/rpc/wire encoded reply; not ordinary sensor JSON.
```

Open with `operation:'list'` and no session ID, then use the returned session ID. Allowed operations are `list`, `start`, the four controls, `state`, `capabilities`, `command`, `read`, `getData`, `stream.open`, `stream.next`, `stream.return`, `disconnect` and `close`. Stream operations bind a returned `streamId` to the same device and session. A command request names its explicit `command` and native `request` input. A registration exposes no commands unless its host specifies `commands:['name', ...]`; only functions declared on the device's `commands` tree can be allowed. Arbitrary `.api` traversal, paths, JavaScript evaluation and cross-session handles remain unavailable.

The BrainFlow adapter declares typed `describe`/`insertMarker` commands; LSL declares `describe`/`clockCorrection`. The demo allows descriptor reads and LSL correction, while marker insertion requires explicit additional host opt-in. Outputs retain native formats and use `{status:'ok', data:nativeResult}` without metric reshaping. Readiness, authorization, deadlines and hardware ownership apply to commands too. See [QUICKSTART.md](../start/QUICKSTART.md) for the same local/remote command workflow.

## Types and wire values

`connectHealthServer<YourDeviceDefinitions>(transport)` retains each registered device's native request/output types and named getter JSDoc. The type argument describes the host schema; it is not a runtime validation claim. A default client offers all common getters with unknown native payloads. Capabilities/state are async remotely. Unsupported getters return the usual explicit failure. Host registrations and `exposeHealthDevice` retain concrete setup hints.

`connectHealthServer(url, {token})` selects the transport from its URL scheme; an explicit transport object remains supported. Remote capability hints are cached from the authenticated listing; reads, startup and commands still reauthorize on the server. Stream settings are sent once on opening. Per-metric batch AbortSignals are stripped from serialized queries and combined into cancellation of that remote request/session; independent remote cancellation requires separate getter requests. Native data fields named `signal` are preserved unless they are actual AbortSignal handles.

If `mapRead` changes the network request shape, describe that shape in your shared host/client definition rather than asserting the unchanged upstream request type. Compile TypeScript host modules to ordinary ESM before supplying their local module URL.

The version-1 wire preserves all 11 typed-array formats, exact signed/unsigned 64-bit values, strings, missing values, exceptional floats, dates, ArrayBuffers, DataViews and ordered Maps. It deduplicates repeated object/view/Map references, so a raw batch and its channel projection do not duplicate shared sample arrays or metadata. Typed bytes are little-endian and contain only the owned view range. Node Buffer arrives as Uint8Array. Native calendar/sample/LSL timestamps, units and missing-value conventions are never silently converted. Sparse array holes arrive as explicit undefined. Functions, accessors, cycles, SharedArrayBuffers and arbitrary SDK class instances are rejected; project such objects explicitly in your host adapter.

Map nodes preserve key/value types,entry order and reference identity under the same byte/node/depth budgets. Map subclasses,own properties/accessors,cycles and duplicate decoded keys reject. The Map node tag requires matching updated client/server builds;older decoders reject that tag instead of silently flattening it. This carries [MRD native metadata](../imaging/MRD.md),bigints and typed samples unchanged through HTTP,socket and worker-hosted servers. The JSON/base64 transport still copies data across the network;it is not a raw high-rate binary socket protocol.

## Bounds, ownership and threading

| Area | Default / behavior |
| --- | --- |
| Sessions | 8 including workers still closing; maximum 128 |
| Pending calls | 4 per session; maximum 32; reject instead of enqueue |
| Open iterators | 4 per session; maximum 32 |
| Operation deadline | 30 seconds, including setup/hook work; configurable100–300,000ms;long averaged streams require an explicit larger budget |
| Idle session | 60 seconds; configurable 1–600 seconds |
| HTTP request / socket input | 64 KiB; HTTP body configurable up to 1 MiB |
| Result | 8 MiB encoded wire; socket outer envelope bounded to 16 MiB |
| Wire structure | 100,000 object nodes / depth 64 by default |
| Socket clients | 16 by default; first authentication frame within 5 seconds |
| Demo HTTP connections | 32; 5-second headers and 10-second request body timeout |

One `stream.next` is one consumer credit, and only one next/return runs for a given stream. Normal iterator return leaves a ready device connected. Device disconnect, client close, transport cancellation, idle expiry or fatal deadline releases/fences sessions. HTTP can resume a session via its header; a socket disconnect releases its owned session. Browser page termination may prevent an HTTP close request; the idle lease remains the fallback. The remote API's lifetime AbortSignal stops work while allowing its final close request to run.

HTTP/socket coordination can run in the dedicated host worker. Each session's module factory, cloud request/serialization and hooks run in its device worker. BrainFlow/liblsl calls remain in isolated native processes; their SDK acquisition threads continue independently. An additional sleeping watchdog thread expires blocked FFI calls even when the parent JavaScript worker disappears. It waits on atomics rather than spinning. Native idle leases and two-second cooperative close remain in force. No automatic resampling, clock correction, local-network scanning or background stream draining occurs.

The generic JSON/base64 wire favors interoperable request/response data and exact types; it adds encoding overhead and is not a zero-copy transport across the network. For sustained high-rate raw lab streams, the existing [binary gateway](BRIDGES.md) retains its direct `readFrame` path and browser decoding worker. Measure your actual channel count/rate before choosing batch sizes. Maximum throughput, multi-host clock synchronization and physical hardware performance have not been established by these tests.

## Task-manager collection and Drive

Trackers has a collapsed **Connect a device or health service** panel. It compares the authorized connection owner with the active profile before setup. Reads remain memory-only previews. Saving requires a numeric tracker, a reviewed finite value, matching explicit units and confirmation. One check-in enters the existing profile's tracker history/audit/Drive sync queue with source/metric/receipt-time provenance. Receipt time is not asserted as measurement time. Raw data and tokens never enter that queue or localStorage. Switching profile or leaving Trackers closes the connection and clears staging. Review existing sharing through the panel's sharing link before saving.

No new Google sharing permission, upload or live account access was performed during implementation. Existing Drive policy controls subsequent synchronization of confirmed check-ins. Raw recordings require an explicitly designed recording/storage workflow; they are not compressed into ordinary check-in fields.

## Validation

After building the main package and installing the optional Node package:

```sh
node --test packages/health-codec/tests/rpc.test.mjs
node --test packages/health-codec-node/tests/server.test.mjs
node --test packages/health-codec-node/tests/server.native.integration.mjs
```

The last command explicitly skips missing SDKs; a skipped run does not establish native validation. To repeat the synthetic app check, build the app, install `playwright-core` into `.temp/health-codec-ui-tools` with scripts disabled, then run `npm run test:device-collection`. It uses an isolated browser and temporary loopback servers, with screenshots/evidence under `.temp/health-codec-ui-check`. Set `HEALTH_CODEC_BROWSER_PATH` for a different Chromium executable; the default is Windows Edge. No existing browser profile or Google account is used. Both the app build script and development bundler now preserve this shared temporary SDK/cache directory.

Focused checks cover wire formats and limits; actual HTTP/socket clients; authorization before/after reads; owner/target fencing; configured hardware leases; CPU-blocked worker termination/quarantine; idle cleanup; login actions; request mapping/business hooks; and dedicated HTTP workers. Real BrainFlow synthetic acquisition and real liblsl int64/string outlets traverse the new server. A direct native-host test verifies that the watchdog interrupts a five-second blocking resolve without parent timeout machinery. Existing native/gateway tests exercise all seven LSL formats, retained raw channels, clock evidence, DSP and cancellation.

An isolated Edge browser check exercises real CORS, wrong-owner rejection, preview, explicit save to the existing sync queue, repeated reads, navigation cleanup, empty credentials on return, and desktop/mobile layout without horizontal overflow. Physical devices, live provider accounts, real Drive uploads, Apple builds and distributed deployments remain separate validation gates.
