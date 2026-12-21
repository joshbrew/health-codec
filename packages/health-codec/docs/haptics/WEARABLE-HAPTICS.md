# Wearable sensing and feedback: choose one route

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Shared workflow](#shared-workflow)
- [Source and setup matrix](#source-and-setup-matrix)
- [Existing server routes](#existing-server-routes)
- [Review evidence and next work](#review-evidence-and-next-work)

</details>
<!-- end guide navigation -->

The approved wearable source review is complete. Six routes have selected software baselines; Actronika's automatic native loader and Teslasuit's vendor ABI remain gated. This is source/simulator coverage, not physical-device acceptance. Import only the device and backend you choose. None of these imports installs a vendor SDK, driver, native binary, ROS, server or another device backend.

## Shared workflow

Every common definition is inert until setup. Register the definitions your app needs, call `start()` with the route's typed setup request, use the supported getters or streams, and close the coordinator. The selected device type supplies its actual methods and native `.api`; unsupported sensor families do not gain invented getters. Common readings retain `data` alongside source-specific `raw` values.

```js
import { createHealthApi, consumeHealthStream } from 'health-codec/api';
import { senseGloveDevice } from 'health-codec/local/senseglove';

// host, deviceId and onFrame come from your application's chosen native bridge.
const api = createHealthApi({
  hand: senseGloveDevice({ host, model: 'nova2' }),
});

try {
  const hand = await api.device('hand').start({ deviceId, hand: 'right' });
  await consumeHealthStream(
    hand.stream('activity', { intervalMs: 20 }),
    onFrame,
  );
} finally {
  await api.close();
}
```

An asynchronous `onFrame` is awaited before another stream value is requested. Return `false` to end consumption; the `finally` closes acquisition. Throwing also returns the iterator before propagating the failure. This helper adds no queue, timer or worker. The SenseGlove cadence is an explicit latest-value poll; callback-based sources keep their own credit/overflow policies instead of being converted to polling. A consumer callback must manage cancellation of its own work.

## Source and setup matrix

| Route | Selectable entry and startup dependency | Data and native access | Control and acceptance boundary |
| --- | --- | --- | --- |
| [bHaptics](BHAPTICS.md) | `health-codec/local/bhaptics`; app-initialized licensed JS/WASM namespace and Player, app credentials | Profile, native device/mapping JSON and explicit status; supplied namespace extensions remain on `.api` | Authored events and explicit motor layouts; owned request-ID stop. Scope is the SDK application, not an inferred single vest. Actual SDK/Player/model acceptance pending. |
| [SenseGlove](SENSEGLOVE.md) | `health-codec/local/senseglove`; app-owned SGCore RPC/host, exact DK1/Nova/Nova2 ID and hand. Optional separate C++ source package | Profile/devices/activity, demand-driven activity stream, full pose/sensors/native host | Force, vibration, Nova2 strap and finite waveform channels stay distinct. Independent native owner enforces hold/idle/cleanup. Actual linked SDK/model acceptance pending. |
| [WEART](WEART.md) | `health-codec-node/weart/device`; built-in TCP worker, app-started middleware, exact full expected inventory and endpoint permissions | Model-selected getters/streams, raw envelopes and native query/cache tools. G1 analog families are not fabricated on Pro | Explicit host-limited force/thermal/texture and global permissions; worker-owned finite hold/stop. Writes report transport progress, not physical acknowledgement. Actual middleware/device acceptance pending. |
| [MANUS](MANUS-GATEWAY.md) | `health-codec/local/manus` plus optional `health-codec-node/manus`; app-built separate C++ gateway and supplied SDK | Profile/devices/activity/stream, complete selected native callbacks, IDs, clocks and host API | Explicit selected-glove finite vibration/stop/status with native worker supervision. Callback drain and runtime release remain native responsibilities. Actual SDK/model acceptance pending. |
| [HaptX research ROS](HAPTX.md) | `health-codec/local/haptx` plus optional `health-codec-node/haptx`; explicit ROS2 domain/topic bindings and host-selected runtime | Pinned research messages, common bound sensor families and raw messages through the existing callback bridge | Research message/control semantics only; no inferred G1/DK2 driver or proprietary pneumatic SDK. ROS/RMW/generated-message and hardware acceptance pending; proprietary SDK access remains gated. |
| [Senso](SENSO-DEVICE.md) | `health-codec-node/senso/device`; built-in worker for explicit driver TCP or DK3 TCP/UDP, selected MAC/hand/version and peer | Activity/events/profile, original packets/bytes/clocks, bounded optional cache and awaited `onObservation` | Older-driver finite vibration is opt-in and worker-supervised. Direct BLE/scales and DK3 finite duration/stop are source-gated. Actual runtime/model acceptance pending. |
| [Actronika](ACTRONIKA.md) | Supplied-host common contract; native loader not implemented without verified SDK ownership/ABI details | Typed source codec, provider callbacks, native API and cached status | Supplied-host/codec software only. Finite tools remain local; automatic vendor loading and physical/native acceptance gated. |
| [Teslasuit](TESLASUIT.md) | Authored injected-host/estimated native bridge; approved SDK absent | Typed copied sensor families, callbacks, native API and status; fields are explicitly authored where vendor verification is unavailable | Estimated code is not verified vendor support. ABI, thread affinity, quiescence and actual SDK/model acceptance remain gated. Stock remote acquisition exposes status/read routes, not actuator dispatch. |

Do not treat `getActivity()` as a shared anatomical model: each route preserves its own coordinates, units and data offerings. Unknown units, source clocks, SDK false returns and absent fields stay explicit. Metric-specific reads consume that source's cursor or cache as documented; use its full event stream when several callback families must be handled together. No common getter promises an atomic cross-sensor snapshot.

## Existing server routes

All routes use the existing [service/HTTP/socket coordinator](../api/SERVER.md) and canonical wire encoding. There is no wearable-specific wire format. Select HTTP without sockets to avoid loading the optional WebSocket backend.

| Route | Registry or embedding contract | Resource and admission boundary |
| --- | --- | --- |
| bHaptics | App-owned authenticated registry/provider | Pin SDK app scope and target policy; cross-process ownership is app-owned. No stock vendor gateway is supplied. |
| SenseGlove | App-owned authenticated native RPC/registry | Reuse one canonical RPC host; exact glove ID/hand/model and native SDK ownership must be preserved. No stock Node addon is supplied. |
| WEART | [`examples/weart-server-devices.mjs`](../../../health-codec-node/examples/weart-server-devices.mjs) | Whole canonical endpoint, pinned inventory and explicit command allowlist. Controls require a separate host grant. |
| MANUS | [`examples/manus-server-devices.mjs`](../../../health-codec-node/examples/manus-server-devices.mjs) | Pinned gateway/SDK/selected gloves, command allowlist and shared native resources. |
| HaptX | `health-codec-node/haptx/server` | Explicit ROS domain-wide key prevents topic aliases from bypassing ownership. Bindings and runtime stay host-owned. |
| Senso | [`health-codec-node/senso/server`](SENSO-SERVER.md) | Exact subject + target audience; metadata/output grants separate; canonical endpoint/MAC or explicit stable resource alias. |
| Actronika / Teslasuit | `health-codec-node/actronika/server` / `health-codec-node/teslasuit/server` | Pinned local provider/backend and stable resource IDs. Global logs/SDK streams require their documented audiences. Their native gates still apply. |

Pass the registry's resource keys and cleanup budget intact. Server admission and authorization before response delivery do not replace physical-device or OS-wide ownership. Coordinate aliases and separate service instances in your host. Unconfirmed startup/stop/cleanup keeps the applicable resource reserved; reconnecting, waiting or changing users is not a release acknowledgement. Late validated cleanup can release a local owner where that route explicitly supports it.

SenseGlove keeps at most 128 active or unconfirmed JS scopes per canonical host. Confirmed cleanup retires an ID only after all earlier native work has settled. Cleanly closed IDs do not consume a lifetime quota. This bookkeeping cap is separate from the optional native worker's16 concurrent-session limit. Missing cleanup stays quarantined; historical close calls cannot release a newer owner.

## Review evidence and next work

[wearable-haptics-audit.json](../../evidence/audits/wearable-haptics-audit.json) records this parent review and its exact rerun checks. The new scope-retirement cases cover260 sequential IDs, bounded outstanding scopes, pre-open aborts, unconfirmed cleanup, late cleanup and an outstanding native read. Existing per-vendor audit files retain their separately dated source/runtime evidence; this review does not upgrade simulated providers into verified SDKs.

Vendor-gated native details remain open. Physical/account/OS/model/firmware acceptance stays priority 1, last. Priority 10 next proceeds to force-feedback device access, then mid-air haptics, including focused ultrasound where an accessible implementation contract exists.
