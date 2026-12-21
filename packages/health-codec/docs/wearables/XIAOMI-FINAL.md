# Xiaomi / Redmi model and access matrix

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

The selected public software review is complete at **3/3**. Overall coverage remains **partial/gated**, with physical devices/accounts deferred to priority 1, last. The [history guide](XIAOMI.md), [local guide](XIAOMI-LOCAL.md) and [TCX replay](../files/TCX.md) describe actual routes; [final observations](../../src/integrations/xiaomi/final-source.json) distinguish implementation from entitlement and model acceptance.

| Route | Software available | Remaining boundary |
| --- | --- | --- |
| Mi Fitness/other observed Xiaomi phone-store publisher | Typed `xiaomiHealthDevice`; explicit observed publisher/native-type mappings, canonical pages, cursors and full native `.api` | App/model/region/version-specific sharing and actual authorized origin/type observations; Apple compilation/device acceptance |
| Documented six-model HR broadcast scopes | `xiaomiHeartRateDevice` with exact setup guidance, standard service probe/decoder, browser or injected Capacitor | Actual GATT/firmware/receiver/permission/model compatibility; optional RR/contact/energy are not guaranteed |
| Watch2 / Watch2 Pro | Existing optional Wear companion, live capability discovery and isolated common `wearDevice` | Actual paired app/signing/foreground sensor/permission/rate/stop/battery acceptance; no proprietary PPG/SpO₂/BIA or complete Health Services API inferred |
| Other Smart Band/Redmi/S-series/local protocols | Observed phone-store/actual-format tools only where authorized; no inherited Wear model or private decoder | Exact public protocol/firmware/capture or model-specific approved native API before dedicated implementation |
| TCXv2 route/activity files | Existing canonical parser, isolated finite common replay, native raw XML, existing worker pipeline | Actual exported Xiaomi file acceptance; not full XSD validation, not all health history |
| Mi Fitness account archive | Documented user-owned download flow | Actual archive members, columns, units, clocks and approved sample/schema; no guessed CSV/JSON parser |
| Earlier/partner Health Cloud | Public historical SDK reference and tracked access gate | Current entitlement, production endpoints/auth/refresh, authorized subjects/scopes, delivery/rate limits and exact responses; no running vendor client/poller claimed |

Model names and platform boundaries are deliberate. The six broadcast identifiers remain those listed in the [local source matrix](../../src/integrations/xiaomi/local-source.json); device names/publisher metadata do not authenticate physical identity. Wear OS on Watch2/Pro is not an API guarantee for every Xiaomi/Redmi product. A phone app can contain imported/historical records; generic read grants do not establish a universal Xiaomi sync field map.

Use one selected import for the desired route:

```js
import { xiaomiHealthDevice } from 'health-codec/local/xiaomi'; // Selected phone-store history.
// Or: xiaomiHeartRateDevice from 'health-codec/local/xiaomi/heart-rate'.
// Or: wearDevice from 'health-codec/local/wear/device',with the explicit existing Wear client/companion.
// Or: tcxDevice/readTcx from 'health-codec/files/tcx',with a caller-supplied file.
```

Core has no runtime dependency or installation hook for native backends. The selected phone/Wear/Capacitor host owns its SDK, permissions and transport; only that host installs what it uses. TCX uses the existing bounded XML engine with no DOM/schema/network runtime. `[common handle].api` preserves native tools; the different transport startup and native data shapes remain explicit. [Installation boundaries](../start/BACKENDS.md).

Physical acceptance still includes original publisher/category/clock semantics, all six HR model/firmware/receiver cases, paired Watch2/Pro foreground/native lifecycle and throughput, battery/delivery gaps, real Xiaomi TCX archives and user/account access. Synthetic packet/XML fixtures, core/browser/HTTP/worker proofs and independent schema validation establish software handling, not those physical facts. The broad account archive and partner-cloud contracts remain separate actionable gates. Next queued integration: HONOR.
