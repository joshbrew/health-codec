# Haply selected monitoring

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Common device workflow](#common-device-workflow)
- [Demand,callbacks and configuration](#demandcallbacks-and-configuration)
- [Independent service-wide events](#independent-service-wide-events)
- [Direct native API and remaining work](#direct-native-api-and-remaining-work)

</details>
<!-- end guide navigation -->

![Force and position protocol](../../assets/icons/haply.svg)

**Selected monitoring stages1–4/4 implemented:**typed native protocol tools, selected browser/Node 22 monitoring connections, common activity/event handles and the [authenticated server review](HAPLY-SERVER.md). These are source/simulator-tested routes; actual Haply Service, CORS/origin policy, device/firmware/OS and sustained-throughput acceptance remain pending. No service, SDK, driver, WebSocket package or backend is installed automatically.

## Common device workflow

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { haplyDevice } from 'health-codec/local/haply/device';

const api = createHealthApi({
  arm: haplyDevice({
    url: 'ws://127.0.0.1:10001/',
    expectedServiceVersion: '3.5.0', // pin your actual /version project_version
    selection: { family: 'inverse3', deviceId: configuredDeviceId },
    endpointAccess: true,
  }),
});

try {
  const arm = await api.device('arm').start();
  await consumeHealthStream(arm.stream('activity'), async (reading) => {
    await onActivity(reading); // return false when this consumer is finished
  });
} finally {
  await api.close();
}
```

Registration validates/snapshots configuration but opens nothing. Setup first reads the bounded native `/version`, requires the exact configured3.5.x version, and only then opens a fresh WebSocket and checks the initial inventory. Setup cannot retarget endpoints, selection, permissions or output. A common startup cancellation token detaches after readiness; the factory's optional `signal` instead controls the permanent connection lifetime.

Start the authorized service through [Haply Hub or the standalone vendor installation](https://docs.haply.co/inverseSDK/). Read `/version` and `/devices` using the [native HTTP tools](HAPLY.md) to obtain your actual version and device IDs. No first-device or guessed-ID fallback is used. Actual service browser-origin/CORS/private-network behavior still needs vendor-runtime acceptance; an application-owned fetch bridge can be supplied explicitly where needed.

The service's inventory/response frames include other devices. `endpointAccess:true` explicitly grants that whole-endpoint raw scope; it is not authenticated participant ownership. `getActivity()` selects the exact configured device without dropping the full frame from `raw`. `getProfile()` returns service/session/selection/configuration provenance. `getDevices()` returns the complete **startup** inventory snapshot, not an automatic rescan. `.api.connection()` is the same concrete native connection used by the handle. `command('status')` reads local counters/cleanup independently of a pending ordinary read; it sends no native query.

`selection.family` is `inverse3`, `verse_grip` or `wireless_verse_grip`. Hints retain that family's native state shape. Current force/torque fields remain native control-state reports inside activity/raw; they are not offered as measured force sensors. Joint angles, quaternions, transforms, unknown fields, raw bytes and source clock strings retain their original semantics. Host `receivedTimeMs` is captured on message receipt and is not device acquisition time. Each local `sequence` belongs to its actual frame, including around queued full snapshots.

## Demand,callbacks and configuration

Each requested state read sends one pre-encoded monitoring probe. The response resolves one outstanding native read; parallel reads are busy. No next probe is sent while an awaited `onObservation(reading,{signal})` or stream consumer holds its reading. There is no prefetch, rate timer, zero-force command, profile configuration, controller takeover or reconnect. Node 22 and modern browsers provide the standard WebSocket/fetch surfaces; other hosts can inject a fresh-socket factory and fetch implementation. Construct the connection/common handle inside your acquisition/module worker to keep decoding and callbacks off the UI thread. The existing optional server worker can host it; the integration adds no native runtime dependency.

Selected device ID and native session ID are checked on every frame. Configuration defaults to `pin`:a changed selected configuration terminates the source. Explicit `configurationPolicy:'follow'` instead associates the new immutable native configuration with each reading. Full configuration notifications have one bounded pending slot; ordinary unsolicited states, excess notifications or identity changes fail visibly. No silent coalescing or fabricated sample timestamps are used.

`timeoutMs` defaults 10s, max 300s, covering the entire version/socket/inventory startup and each state read plus observer. `closeTimeoutMs` defaults 2s, max 30s. Response loss, abort, callback failure, wrong session/configuration or malformed/over-capacity input closes the generation. A timed-out read cannot be reused for a late response. Socket cleanup is confirmed only by its close event; timeout/factory uncertainty returns `forced:true`. Genuine late closure retires local socket ownership while the historical close receipt stays unchanged. Repeated close calls share one promise. No output was dispatched and the receipt makes no physical-stop claim.

Wire/JSON/validation caps are shared with the [protocol tools](HAPLY.md). Version responses additionally default 16 KiB, max 1 MiB and at most 1024 stream chunks. Socket buffered bytes plus a probe default 64 KiB, max 1 MiB. Startup HTTP work is abortable; late returned bodies are cancelled and cannot create a late socket. These logical limits do not measure the vendor service or browser's total heap.

## Independent service-wide events

```js
import { haplyEventsDevice } from 'health-codec/local/haply/device';

const events = haplyEventsDevice({
  url: 'ws://127.0.0.1:10020/',
  serviceUrl: 'http://127.0.0.1:10001/',
  expectedServiceVersion: '3.5.0',
  serviceWideAccess: true,
});
// Register events in createHealthApi;use start/getEvents/stream('events')/close.
```

Events report the whole service, including other sessions/devices. They have a separate explicit grant, endpoint, version origin and common handle. Native events have no asserted acquisition clock, so the library does not manufacture a canonical timestamp. They send **no** application messages. Quiet event reads have no native idle timer; caller cancellation and common-coordinator deadlines still apply. An awaited event observer retains its finite timeout.

The event FIFO defaults 32 records/max 4096 and 1 MiB original UTF-8 queue bytes/max 32 MiB, excluding one consumer-held event. It allocates one fixed-capacity ring, uses constant-time enqueue/dequeue, and closes on overflow instead of overwriting history. Event decode/read/callback faults close only that connection; the independently selected state connection is not stopped. Optional observers are awaited on consumer reads, not invoked by an unbounded background drain.

## Direct native API and remaining work

Import `connectHaply` or `connectHaplyEvents` from `health-codec/local/haply/connection` for a native `read(signal?)`, `profile()`, `status()`, `close()` and `closedPromise` workflow. Native `.api` exposes original inventory/version and the checked close receipt. Pure command/HTTP tools remain independently selectable from `health-codec/local/haply`; the monitoring connection has no arbitrary writer. The [published unit/persistence conflicts](HAPLY.md) still gate managed force/position output. There is no inferred finite servo executor.

The [stage 4 server review](HAPLY-SERVER.md) is complete, including independent audiences, HTTP/socket workers, authorization before egress, aliased resource accounting and unconfirmed cleanup. Actual vendor service, CORS/private-network/mixed-content policy, hardware, firmware and throughput remain priority 1, last. Validation uses injected fault fixtures, real loopback HTTP/WebSockets, actual browser module workers, and offline selected packages with strict concrete types; no physical device or vendor runtime was executed.
