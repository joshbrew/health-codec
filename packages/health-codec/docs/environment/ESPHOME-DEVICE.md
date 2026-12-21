# ESPHome selected native devices

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Guided setup and selection](#guided-setup-and-selection)
- [Cached getters and callbacks](#cached-getters-and-callbacks)
- [Full native/proxy access](#full-nativeproxy-access)
- [Optional logs/camera and limits](#optional-logscamera-and-limits)
- [Verification and source scope](#verification-and-source-scope)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/esphome.svg" width="22" height="22" alt="ESPHome"> Priority10 / ESPHome selected baseline4/4 is complete. Web reads/events and native codec/transport remain independent. [Final review](ESPHOME-FINAL.md) covers model,permission,setup and backend limits;real-device acceptance remains priority1,last.

```ts
import { createHealthApi } from 'health-codec/api';
import { esphomeNativeDevice } from 'health-codec-node/esphome/device';

const node = createHealthApi({
  node: esphomeNativeDevice(
    {
      heartRate: { domain: 'sensor', objectId: 'pulse' },
      sleep: { domain: 'text_sensor', name: 'Sleep' },
      activity: { domain: 'binary_sensor', key: 2 },
    },
    {
      host: '192.168.1.50',
      encryption: { mode: 'noise', psk },
      targetUserId,
      connectionId,
    },
  ),
}).device('node');

await node.start({});
const r = await node.getHeartRate();
if (r.status === 'ok') {
  console.log(r.data.heartRate.state); // number|undefined,native wire presence.
  console.log(r.raw.entity.data.unit_of_measurement); // Metadata stays separate.
}
const profile = await node.getProfile();
await node.disconnect();
```

Map only the health metrics your application supports. The host chooses the semantic mapping; mapping a scalar sensor to PPG does not make it a waveform or medical measurement. Concrete bindings infer each native domain's expected fields and raw sample type. Unmapped metric getters are absent from the concrete TypeScript handle/capability list. `getProfile()`, `getDevices()` and `getEvents()` use the same session.

## Guided setup and selection

Construction/import is inert. `apiReady:false` returns firmware/network permission guidance without I/O. If encryption is omitted from the definition, `setup({})` returns a token action; the host can then call `start({encryption:{mode:'noise',psk}})`. A configured credential source cannot also be overridden at setup. Host, port, user and entity bindings cannot be retargeted through setup/getter requests. No firmware/key provisioning, password fallback or node configuration is performed. [Transport setup](ESPHOME-TRANSPORT.md) covers IP/PSK/encryption and [web setup](ESPHOME.md) covers browser-native alternatives.

After native Hello/DeviceInfo readiness, the owner requests `ListEntitiesRequest`, consumes the real `ListEntitiesDoneResponse`, resolves every selected identity, then subscribes to native state delivery for data bindings. Start means discovery and selection completed; there is no fabricated initial-state completion marker. First getters return an observed cache entry or wait for its first packet under a bounded deadline. A missing/ambiguous discovery match rejects with `identity`; a selected entity not yet observed stays in `unobservedKeys`, without a fabricated reading or availability claim.

Each selector has a `domain` and exactly one of:

| Selector | Matching rule |
| --- | --- |
| `objectId` | Exact native discovery `object_id`; no web slug/name conversion |
| `name` | Exact native discovery name, including UTF8/spaces; ambiguity rejects |
| `key` | Unsigned fixed 32 native key; zero valid |
| `deviceId` | Optional native sub-device numeric ID; omission selects main device0 |

Native identities are `(domain,deviceId,key)`. Protobuf omitted numeric IDs use zero **only for lookup**; native payload fields are not filled in. The profile exposes original metadata, sub-device fields, keys and capability arrays so an agent can discover the correct descriptors first. Empty bindings are supported for discovery/profile-only setup, without automatic state subscription:

```ts
const discovery = createHealthApi({
  node: esphomeNativeDevice({}, options),
}).device('node');
await discovery.start({});
const catalog = await discovery.getProfile(); // All initial native catalog descriptors.
const devices = await discovery.getDevices(); // Original DeviceInfoResponse,including devices/areas.
await discovery.disconnect();
```

The initial catalog covers all 27 discovery message shapes in the pinned schema:26 entity kinds plus services. Stock2026.10.1's discovery iterator enumerates25 entity kinds plus services; **siren remains schema compatibility**, not a claim that stock firmware enumerates or supports it. Actual compiled features/models determine what is present. Buttons and services are metadata-only; they appear in the catalog and owner selections without an invented current measurement. They cannot be bound as common signal getters. Native button/service commands remain available explicitly through the underlying session.

Data domains include sensor, binary_sensor, text_sensor, switch, cover, fan, light, climate, water_heater, number, select, lock, siren (schema compatibility), media_player, alarm_control_panel, text, date, time, datetime, valve, update, event, camera, infrared and radio_frequency. State DTOs retain all pinned expected fields. Event packets use `kind:'event'`, IR/RF timings use `signal-event`, and camera packets use `camera-chunk`; they are the latest **observed packet**, not durable state/history or an assembled image. IR/RF share a native wire message; an ambiguous catalog key across the two domains closes with `identity`, even when only one is selected.

## Cached getters and callbacks

Native `.data` remains wire-present only. Zero, false, empty strings, NaN, missing_state and absent fields stay distinct; later state fields never inherit an earlier value. Units and discovery metadata stay separately at `sample.entity.data`. Raw samples retain the full native record, original ciphertext/plaintext frames, protobuf bytes, host receipts and source labels. Common results group that native DTO under the selected metric; no universal health schema or conversion is imposed.

`getProfile()` returns a snapshot containing `peer`, `catalog`, `selected`, `entities`, `unobservedKeys`, `metadataOnlyKeys`, `events` and a retained-byte estimate. `getEvents()` returns latest selected packets, not a replay/log archive. `getDevices()` returns the original `DeviceInfoResponse`. The same underlying native record is shared by duplicate bindings; cache reference accounting avoids charging/storing another wire copy. Selected state updates continue while application callbacks await their bounded credits.

```ts
import { consumeHealthStream } from 'health-codec/api';

await consumeHealthStream(node.stream('heartRate', {}), async (reading) => {
  if (reading.status === 'ok') await save(reading.data.heartRate, reading.raw);
  // Return false to finish this common subscription;disconnect owns the source.
});
```

A common stream replays relevant selected cache, then delivers matching live packets. Unrelated entities and control messages do not consume its callback credits. A paused/slow consumer cannot grow an unbounded queue:overflow closes acquisition rather than silently dropping selected updates. Only one common cursor is active per physical session, following the shared callback bridge's ownership rules. Getters use cached data and do not issue periodic reads or reset subscriptions.

## Full native/proxy access

`.api.connection()` exposes the selected owner; `.api.connection().session` retains the complete [typed native session](ESPHOME-TRANSPORT.md), including every client-direction message, peer metadata and raw `.api.port`. The owner continuously holds `session.messages`, so use `subscribe()` or definition `onRecord` rather than competing for a second native cursor. No proxy/GATT/serial service is activated implicitly.

```ts
const owner = node.api.connection();
const unsubscribe = owner.subscribe(
  (record) => {
    if (
      record.event.kind === 'message' &&
      record.event.name === 'BluetoothGATTReadResponse'
    ) {
      saveNative(record.event.message.data, record);
    }
  },
  {
    filter: (record) =>
      record.event.kind === 'message' &&
      record.event.name === 'BluetoothGATTReadResponse',
  },
);
await owner.session.send('BluetoothGATTReadRequest', { address, handle });
// Keep the subscription while the host processes responses.
// Later,when finished: unsubscribe();
```

Up to 16 native subscribers can inspect the full discriminated native record types, including unknown future IDs and proxy/control responses. Filters run before credit accounting. Definition `onRecordFilter(record)` also selects traffic before its callback credits and is installed before discovery. Subscriber sets are snapshotted per record:removals suppress later delivery and newly added callbacks start with the next record. Unsubscribe stops future delivery; it does not disable firmware feeds, cancel host-owned in-flight work or revoke permissions. Definition `onRecord(record,session)` is installed before discovery, so a host can handle initial native requests such as `GetTimeRequest` with its explicit clock/timezone policy. No automatic host time or invented clock is supplied.

Later explicit native re-list commands remain observable through native callbacks without silently remapping the active cache. Reconnect to rebuild the selected initial catalog. Native raw reads on `.session.messages` or `.session.api.port` while the owner is active bypass coordination and can disrupt the session; use the standalone transport when you want to own that cursor yourself.

An owner-only import avoids the common getter/bridge runtime:

```ts
import { connectEsphomeDevice } from 'health-codec-node/esphome/session';

const owner = await connectEsphomeDevice(
  {
    pulse: { domain: 'sensor', name: 'Pulse' },
    button: { domain: 'button', name: 'Button' },
  },
  options,
  {
    onRecord(record, session) {
      /* Full native setup/proxy hooks. */
    },
  },
);
const pulse = await owner.current('pulse');
const selected = owner.snapshot(); // button metadata is present;no button current getter.
await owner.close();
```

## Optional logs/camera and limits

`includeLogs:true` explicitly sends a native log subscription with `dump_config:false`; `logLevel` defaults 3 (INFO). Despite `dump_config:false`, the pinned firmware can log and clear saved ESP32 crash diagnostics when its crash handler is compiled in. Opting into native logs is not guaranteed to be a purely non-mutating read. Logs remain bytes and can include invalid UTF8/ANSI. They are delivered live through configured native observers and, when enabled, common event streams; they are not retained as an archive. Startup packets can arrive before a common subscription exists. `includeNativeEvents:true` opts other non-entity native traffic into the common events route; full native observers remain independently explicit. Selection filters local caches/delivery, not firmware-wide transmission, network disclosure or authorization.

Mapping a camera never activates it. Choose explicit `camera:{single:true}` or `{stream:true}`, or send the native `CameraImageRequest` yourself. This request is node-global, matching the native protocol. Explicit stream mode renews the five-second firmware lease every two seconds; single mode has no renewal timer. Closing stops renewals and prevents late sends from rearming them; it does not guarantee immediate camera stop or revoke other clients. Raw session users own their own renewal. `stats().cameraRenewals` counts completed renewals; `cameraRenewalScheduled` reports an owned timer, not physical status. The cache preserves the latest native chunk and `done` field; it does not concatenate images, claim a complete video frame or add timestamps. IR/RF timings remain native signed microseconds, not inferred optical/PPG data.

The owner uses the transport's bounded paused TCP reader and task yields. Unlike the raw transport, its idle read deadline defaults to `null` so quiet event-driven devices remain connected without polling. An explicit `readTimeoutMs` still applies; partial-frame/startup/close bounds remain active. Discovery adds default 10s, max 300s, to await the real list completion after transport setup. First-state getters default 10s, max 300s; abort/deadline closes acquisition. Defaults:max 512 descriptors (max 4096), 4 MiB expanded retained catalog/cache (max 64 MiB), four outstanding asynchronous callbacks (max 64), 1 MiB callback retention (max 64 MiB), 16 native subscribers and 64 first-state waiters. Up to 16 early native state/event/chunk records/64 KiB are staged until identities resolve, with original receipt/raw data and without double-delivering native observers. Overflow is explicit.

One owned background cursor handles state/cache updates and native ping/disconnect processing. Reference counts share original records across bindings; callback byte estimates include retained entity metadata. These are conservative expanded-memory budgets, not a JS heap hard quota. Host callbacks that keep data after completing their promises own that retention. Close publishes one idempotent promise before abort callbacks, clears caches/listeners/waiters, aborts the transport and awaits both its cleanup receipt and the reader. `.api.lastCloseResult` preserves common disconnect or failed-start cleanup. No reconnect, polling, SDK, firmware or extra backend is installed.

## Verification and source scope

58 focused checks (52 selected-device plus 6 final-review regressions) exercise every schema discovery/data family plus selection ambiguity, device IDs/zero/defaults, early records, raw units/omission, proxy callbacks, camera chunks, credit overflow, cleanup and common setup/getters/streams. An independent `noiseprotocol` TCP peer supplies encryption. An actual Node worker runs the full selected/common workflow; the existing authenticated server worker preserves raw bytes/catalogs and denies unlisted actuation. Offline installed-package verification actually compiles a strict consumer against the installed declarations. These are software/protocol checks, not real-board/firmware acceptance.

[Pinned source facts](../../src/integrations/esphome/device-source.json) · [Native transport](ESPHOME-TRANSPORT.md) · [Codec types](ESPHOME-NATIVE.md) · [Tracked queue](../../../../docs/health-codec-priority-queue.md)
