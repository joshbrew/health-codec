# Airthings current Publisher and webhook feeds

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Publisher setup and familiar handles](#publisher-setup-and-familiar-handles)
- [Native data,clocks and bounded flow](#native-dataclocks-and-bounded-flow)
- [Webhook payloads and authentication](#webhook-payloads-and-authentication)
- [Current-service and acceptance boundaries](#current-service-and-acceptance-boundaries)

</details>
<!-- end guide navigation -->

The selected Airthings software review is **3/3 complete**. This entry adds current MQTT Publisher sensor/hub streams and all seven current webhook event types. The family remains partial for documented contract gaps listed in [the final source matrix](../../src/integrations/airthings/final-source.json); live accounts, radio/firmware and deployment acceptance remain priority 1, last.

Use `health-codec/cloud/airthings-push`. It imports no MQTT package, broker, REST client, Node server, Python, BLE or Atom backend. MQTT.js5.16.1 was installed only as a temporary test tool and verified against a real local Aedes1.2.0 broker. Browser applications choose a compatible WebSocket MQTT client; Node hosts may choose MQTT/TLS. The library does not create a broker or install its backend.

## Publisher setup and familiar handles

```ts
import { connectAsync } from 'mqtt'; // explicitly selected app dependency
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { airthingsPublisherDevice } from 'health-codec/cloud/airthings-push';

const client = await connectAsync(brokerUrl, hostTlsAndAuthOptions);
const room = createHealthApi({
  room: airthingsPublisherDevice({
    kind: 'sample',
    client,
    accountId,
    locationId,
    serialNumber,
    targetUserId,
    connectionId,
  }),
}).device('room');
await room.start({});
await consumeHealthStream(
  room.stream('temperature', { signal }),
  async (result) => {
    if (result.status === 'ok') await saveNativeReading(result.raw);
  },
);
await room.disconnect(); // releases this subscription,leaves shared client connected
await client.endAsync(); // only the application that owns the client ends it
```

Configure **MQTT Publisher** in the Business dashboard first. Select locations, event types, units and your broker credentials. Cloud publishing requires a reachable broker. The default topic is `${account_id}/${location_id}/${serial_number}/${message_type}`. `airthingsPublisherTopic` renders a selected topic without network access. `topicTemplate` supports documented variables and fixed prefixes; it must retain `${serial_number}` for a single-device handle. It cannot contain wildcards, unknown variables or invalid topic characters. Each handle subscribes to one exact topic with QoS0.

Your host supplies an already connected client with appropriate TLS/authentication and publishing/subscribing ACLs. Account/location/serial labels are routing fences, not cryptographic sender identity. When the client is not connected, setup returns bridge guidance before subscribing. A browser cannot directly open raw MQTT/TLS sockets; use an authenticated broker WebSocket endpoint or an explicitly selected Node gateway. No silent security downgrade, reconnect, mode change or remote Publisher configuration is attempted.

`kind:'sample'` exposes `getTemperature`, `getPressure`, `getEvents` and corresponding streams. `kind:'metadata'` exposes `getProfile`, `getEvents` and streams; it does not invent sensor getters. All original client methods remain typed at `.api.connection().client`, including methods added by your host. The source never publishes, ends the shared client or changes its reconnect policy. Exact-topic leases prevent duplicate owners; different topics on one client remain independent.

For Hub status, use its own serial with `kind:'metadata'`. Native `lastSeenDevices` and `devices` maps are preserved. These are status/capability observations, not proof of every Hub/model/firmware combination.

## Native data,clocks and bounded flow

Sample payloads retain `temp`, `humidity`, `co2`, `tvoc`, `pressure`, `pressureDifference`, `radonShortTermAvg`, `pm1/pm25/pm10`, `light`, `lux`, `soundLevelA`, `rssi`, `batteryPercentage`, `sensorUnits`, `ratings`, names and unknown extensions. Not every device publishes every field. Missing fields remain absent, null remains null, and zero remains zero. Native unit dictionaries are not rewritten; for example the `voc` unit key can accompany a `tvoc` value. Common temperature/pressure descriptors report the native unit or undefined, without conversion or guessed units.

`AirthingsPublisherReading<K>` retains the complete typed `message`, original owned `raw` bytes, topic, QoS/retain/dup flags, source labels, sequence and host `receivedTimeMs` including 0. Buffer payloads are copied into independent Uint8Arrays before the host can reuse them. Unknown JSON fields remain in the native message. Standard JSON duplicate-key behavior applies; no alternate earlier envelope is created.

Sender `recorded` text is preserved, including an absent offset. Metadata `lastSeen` is typed number/string/null because the vendor example and field table differ. Neither becomes UTC automatically. Host receipt time is separate from source acquisition/status time. Relative light percent, lux, A-weighted sound and pressure difference keep their distinct native meanings; there is no inferred audio waveform or clinical metric.

One JSON message is limited to 64 KiB, 4096 nodes and 16 nested levels. Invalid UTF8, nonfinite numbers and invalid known fields reject. Raw bytes are copied once by the decoder. The bridge uses a conservative retained-memory estimate; default capacity is four readings/1 MiB, including the sample held by an awaited consumer. Configure `maxBufferedReadings`/`maxBufferedBytes` explicitly for larger workloads. Overflow closes the source rather than silently dropping queued readings. Awaited consumers retain canonical callback credit; QoS0 publishers themselves cannot be backpressured by this callback bridge.

Retained packets are skipped by default. `allowRetained:true` preserves their retain flag and does not declare them fresh measurements. Foreign topics on a shared client are ignored; wrong serials or invalid data on the selected topic fail closed. The dashboard connectivity-test message uses a dummy topic/serial and does not become selected-device data.

Subscribe acknowledgement defaults to 10s and close to 2s. `operationTimeoutMs` and `closeTimeoutMs` are bounded configurable settings. Cleanup detaches listeners first, then unsubscribes. `.api.lastCloseResult` and captured native connection `.closeResult` report forced cleanup. Unsettled subscribe/unsubscribe work retains its topic lease until acknowledged; terminal uncertainty requires a fresh host client rather than bypassing ownership. The source does not leave a polling loop or reconnect timer behind. Worker-capable hosts can run the same entry without importing another backend.

## Webhook payloads and authentication

`decodeAirthingsWebhook(bytes)` returns a discriminated native envelope for sample, Hub metadata, mold, virus-risk, hourly-radon, occupancy and ventilation feeds. `specVersion:'0.2'`, native event type, source, id, labels, time, all rows, unit/rating dictionaries and original bytes are retained. Occupancy and ventilation remain complete arrays; they are not flattened or silently reduced to the latest point. The deprecated Airly event and unknown versions are not inferred as supported current formats.

```ts
import {
  createAirthingsWebhookVerifier,
  airthingsWebhookTypes,
} from 'health-codec/cloud/airthings-push';

const webhook = createAirthingsWebhookVerifier({
  accountId,
  source: observedDashboardWebhookSource,
  serialNumbers,
  headerName: 'x-airthings-hook',
  secret: hostRandomSecret,
  metricsByEventType: { [airthingsWebhookTypes.sample]: ['room'] },
});
const provider = {
  ...businessProvider,
  verifyWebhook: webhook.verifyForReconciliation,
};
// Register provider with the canonical CloudEngine.
// Your bounded HTTP handler supplies exact body bytes:
await engine.ingestWebhook('airthings-business', {
  headers,
  body: rawBody,
});
// Acknowledge promptly after the durable enqueue;run REST jobs asynchronously.
```

Configure that custom header in the native webhook settings. The manufacturer documents static headers, not a body HMAC signature. The verifier compares SHA-256 digests over fixed-length arrays and does not claim a signed message or signed freshness. Secrets require at least 32 characters and never appear in hints, errors or status. Duplicate-case headers, accessors, unmapped types, unselected serials and different configuration source URLs reject. Source URLs are compared as labels and never fetched.

`.verify` returns an authenticated **hint** with full native event/bytes, stable fingerprint, `hintOnly:true` and `signedFreshness:false`. Fingerprints include complete canonical content and account scope, so JSON whitespace/key order do not define delivery identity and reused sender IDs do not discard changed data. Original bytes remain unchanged.

`.verifyForReconciliation` additionally requires an explicit UTC offset in envelope `time`; default age bound is 15 minutes with 60 seconds future tolerance. Offset-free native examples can be inspected through `.verify`, but cannot acquire an inferred timezone through reconciliation. It returns only host-fixed metric names and upstream membership. It does not admit incoming samples, choose a participant from payload fields, or supply records/deletion claims. The canonical engine owns durable replay dedup, linked-user authorization, quota and REST history reconciliation. A native event extension cannot select another metric or target user.

Native webhook delivery requires a prompt response and has no automatic retry. Retain scheduled REST reconciliation for missed webhook/QoS0 messages. An application receiving unzoned hints needs an explicit trusted-host policy; the package does not silently treat host timezone as sender UTC.

## Current-service and acceptance boundaries

The manufacturer retired its hosted MQTT broker after September 2026. This API uses current Publisher-to-your-broker semantics; it does not implement or alias the old `mqtt.airthings.com` certificate/topic/payload format. Publisher and webhook connection-management settings remain in the native dashboard; no undocumented private management endpoint is guessed.

Local broker interoperability, browser module-worker, typed MQTT.js compatibility, authenticated worker HTTP, offline core-only installation and focused lifecycle/replay tests are software evidence. Production broker TLS/ACL/certificates, browser WebSocket deployment, real Publisher/webhook accounts and physical devices remain priority 1, last. No universal firmware/model compatibility or guaranteed lossless delivery is claimed.

[Push source matrix](../../src/integrations/airthings/cloud/push-source.json) and [family final matrix](../../src/integrations/airthings/final-source.json) link the primary references: [Publisher setup](https://developer-business.airthings.com/docs/mqtt-publisher-getting-started), [payloads](https://developer-business.airthings.com/docs/mqtt-publisher-topics), [webhook events](https://developer-business.airthings.com/docs/webhooks-event-types), [webhook delivery/authentication](https://developer-business.airthings.com/docs/webhooks-faq), and [broker retirement](https://developer-business.airthings.com/docs/mqtt-introduction).
