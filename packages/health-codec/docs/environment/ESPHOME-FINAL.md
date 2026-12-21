# ESPHome coverage and deployment review

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Choose only the route you need](#choose-only-the-route-you-need)
- [Firmware and model coverage](#firmware-and-model-coverage)
- [Permissions and effects](#permissions-and-effects)
- [Callback ownership and resources](#callback-ownership-and-resources)
- [Evidence and remaining acceptance](#evidence-and-remaining-acceptance)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/esphome.svg" width="22" height="22" alt="ESPHome"> **Selected baseline complete:4/4.** Contracts are pinned to ESPHome2026.10.1,not inferred from a marketing model list. Each node's firmware configuration determines which sensors,entities and proxy features exist. Physical devices,credentials,platform deployment and sustained acquisition acceptance remain priority1,last.

## Choose only the route you need

| Import | Environment and setup | Data and native access | Included backend |
| --- | --- | --- | --- |
| `health-codec/local/esphome/web` | Browser/worker or Node 22+ fetch; configured web-server URL, exact entity names/optional sub-device, host authorization headers | Explicit GETs for 23 web entity kinds; typed native response, original bytes/text/JSON and common mapped getters | None; does not include SSE or TCP |
| `health-codec/local/esphome/events` | Browser/worker or Node 22+ streaming fetch; same web-server deployment/authorization | Owned `/events` stream, selected state cache, configuration, ping, sorting and opt-in logs; raw SSE records and common streams | None; does not include TCP |
| `health-codec/local/esphome/native` | Any supported JS runtime; host supplies bytes | 184 protobuf shapes, 160 wire IDs, 50 enum groups, 882 fields; plaintext and opaque encrypted frame parsing | No network or cryptography |
| `health-codec-node/esphome` | Node 22+, host-selected IP/port and explicit Noise PSK or explicit local plaintext | Raw owned TCP session; typed sends, one demand cursor and full native `.api.port` | Node/OpenSSL only; crypto loads on encrypted connection |
| `health-codec-node/esphome/session` | Same native setup plus exact selected identities | One background cursor, discovery, catalog, typed state/event/chunk cache and full native session | Owned Node transport; no common bridge until selected |
| `health-codec-node/esphome/device` | Same setup; map only the metrics the host intends to expose | Familiar `start`, mapped getters, streams, `disconnect`; native owner at `.api.connection()` | Owned transport plus canonical common bridge |

The core package has no runtime or optional backend dependency. The Node entries require no Python, vendor SDK, firmware download or alternate integration. Python Noise and Google protobuf are independent development oracles only. GET's measured selected graph is 23,796 bytes/three modules, SSE43,418/four modules and pure native codec177,056/one module; these are uncompressed proof outputs, not whole-package sizes. Worker acquisition and the existing authenticated server are independently chosen host arrangements.

## Firmware and model coverage

Native API Hello reports major1/minor19 in the pinned source. The schema includes27 discovery shapes:26 entity kinds and user services, with 25 data-domain relationships. Buttons/services are metadata-only. The stock discovery iterator enumerates25 entity kinds plus services; **siren is retained schema compatibility only**. No siren stock enumeration or arbitrary board/model acceptance is claimed.

Native data domains are sensor, binary_sensor, text_sensor, switch, cover, fan, light, climate, water_heater, number, select, lock, siren, media_player, alarm_control_panel, text, date, time, datetime, valve, update, event, camera, infrared and radio_frequency. The profile tree is the single authority for discovery/state relationships; its declarations are generated and checked against the pinned schema. Native DTOs retain field presence, zero, false, empty strings, NaN, bytes and uint64 bigint. Units/discovery metadata remain separate from each received state; host receipt times do not become source clocks. A generic metric binding names a host-selected semantic relationship and does not establish medical meaning or waveform quality.

Selection requires a domain and exactly one exact `name`, `objectId` or unsigned fixed 32 `key`; optional `deviceId` defaults 0 only for lookup. Readiness requires the real `ListEntitiesDoneResponse` and unique matches. It does not assert initial states have all arrived. IR/RF share a wire message; colliding catalog identities relevant to a selection reject rather than guessing. Later re-list responses remain available through native callbacks; reconnect explicitly rebuilds the selected catalog.

## Permissions and effects

| Operation | Host responsibility and effect |
| --- | --- |
| Web GET/SSE | Enable the firmware web server and authorize its URL. Cross-origin, mixed-content, private-network and browser HTTP authentication policies still apply; credentials are host-supplied headers. No cookies, redirect following or actuation is introduced. |
| Native connection | Enable native API and supply its PSK. No password fallback, key provisioning, DNS discovery or automatic encryption downgrade. ServerHello labels alone are untrusted; configured labels are checked again in encrypted Hello/DeviceInfo. A shared PSK is not unique physical-device attestation. |
| State subscription | Selection filters local delivery/cache, not firmware-wide transmission, network disclosure or permissions. Stock firmware may send all subscribed entity states. |
| Native logs | Explicit `includeLogs:true` sends `SubscribeLogsRequest` with `dump_config:false`. Pinned firmware can still log and **clear saved ESP32 crash diagnostics** when its crash handler is compiled in. Opting into logs is not guaranteed to be a purely non-mutating read. |
| Camera | No activation from a binding alone. Explicit `camera:{single:true}` requests a snapshot; `{stream:true}` starts and renews the firmware's five-second node-global stream lease every two seconds. Raw session users own their own renewal. Only latest native chunks are cached; there is no image assembly. |
| Native sends/proxies | Full client-direction APIs remain available for explicit actuation, Bluetooth/serial proxy commands, services, time responses and other compiled features. The host chooses commands, permissions and clock policy; no proxy activation or host time is invented. |
| Disconnect | Stops owned acquisition, timers, callbacks and renewal, clears caches and awaits cleanup. It does not revoke keys, disable firmware or guarantee immediate physical camera stop. The pinned stream lease can expire after five seconds without renewal; another client may keep it active. |

Common setup is inert and guides missing token/native permission requirements. Credentials have one configured or setup-supplied source; setup/getter requests cannot retarget the host, user or selected identities. Applications own registration, participant consent, secret storage, network policy and access control for their own server. The demo server rejects unauthenticated clients and unlisted actuation commands; that does not constrain direct raw native access granted by the host.

## Callback ownership and resources

The selected owner consumes one background native cursor. Use `onRecord(record,session)` or `subscribe(callback,{filter})` for proxy/control traffic, not a second reader. `onRecordFilter` is installed before discovery and runs before asynchronous callback credit accounting. Common route filters and subscriber filters also run before credits. The subscriber set is snapshotted per record:removal suppresses remaining delivery and new subscriptions begin with the next record. Filters are synchronous boolean functions; asynchronous handlers have bounded credits.

An explicit camera stream has one renewal timer and serialized native sends; single requests and non-camera sessions allocate no renewal timer. `stats().cameraRenewals` counts completed renewals; `cameraRenewalScheduled` reports an owned timer, not physical camera state. Closing prevents rearming after a late send completes.

Defaults include512 catalog descriptors, 4 MiB expanded retained records, four outstanding asynchronous callbacks/1 MiB callback retention, 16 subscribers, 64 first-state waiters and 16 early records/64 KiB. Limits are validated and overflow closes acquisition explicitly. No unbounded replay queue, periodic state polling or automatic reconnect is added. The transport retains independent startup, partial-frame, write and close deadlines; selected-owner idle reads default to `null` for quiet event-driven nodes. Cached state, events and chunks preserve their distinct kinds; they are not a durable medical/log archive.

## Evidence and remaining acceptance

393 focused checks accumulated across web47, SSE51, native codec199, transport38, selected owner/common52 and final review 6. The final increment reruns58 affected tests and strict consumer declarations, including 307 factory bindings. Independent encrypted TCP peers, actual Node workers, the authenticated server and offline installed-package strict compilation exercise the owned implementation without a device SDK. Earlier browser-worker/web/protobuf proofs remain archived with source/runtime hashes.

Priority 1 retains configured boards/firmware/PSKs, actual sensor/camera/log/proxy capabilities, non-Windows platforms, browser/mobile network policies, sustained throughput, power/disconnect/recovery and shared-client camera behavior. MQTT and firmware generation/provisioning are outside this selected baseline; no adapter for those routes is claimed. Any clinical interpretation or safety-critical control belongs to the host application and actual device acceptance.

[Common device setup](ESPHOME-DEVICE.md) · [Web GET/SSE](ESPHOME.md) · [Transport](ESPHOME-TRANSPORT.md) · [Wire codec](ESPHOME-NATIVE.md) · [Pinned final sources](../../src/integrations/esphome/final-source.json) · [Audit](../../evidence/audits/esphome-audit.json) · [Queue](../../../../docs/health-codec-priority-queue.md)
