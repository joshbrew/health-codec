# Movano Evie / separate EvieMED access audit

<!-- generated overview -->

[All drivers](../README.md) / [Watches and rings](../README.md#watches-and-rings) · [Detailed guide](../../../docs/wearables/EVIE.md)

**Check what access is missing for Evie or EvieMED.** A verified data format and access agreement are still needed. No direct reader is available.

**External resources** · [Evie Ring](https://eviering.com/products/evie-ring) · [iOS app](https://apps.apple.com/us/app/evie-ring/id1636846759)

<details>
<summary>Supported formats and testing limits</summary>

Evie/EvieMED access inventory

Cloud, BLE, native publisher and export schemas unestablished. Adapter deferred.

[Manifest](integration.json) · [Backend setup](../../../docs/start/BACKENDS.md)

</details>

This page covers access requirements. There is no device connection to run yet.

## Access requirements

Source/access review complete;no Evie factory,metric getter,SDK,export reader or radio/cloud connection is implemented.

[Requirements and supported operations](../../../docs/wearables/EVIE.md)

<!-- end overview -->

[Access guide](../../../docs/wearables/EVIE.md) · [route manifest](integration.json) · [primary-source observations](source.json).

This folder records the source/access audit and exact missing contracts. It provides no public runtime entry,no factory and no invented sensor DTOs. Direct cloud,phone-store sharing,exports,BLE and EvieMED SDK access remain individually gated.

Generic HealthKit/Health Connect tools are available elsewhere for records actually observed in an authorized store. Their existence does not establish an Evie integration. Consumer Evie,clinical EvieMED and unrelated similarly named apps are not interchangeable. No SDK/backend is installed or bundled by this audit.

<!-- generated driver guide -->

## Movano Evie and EvieMED: source/access audit

**Priority 10 / Evie:review complete; access-gated. No device adapter is implemented.** The audit separates consumer Evie, clinical EvieMED and the different possible data routes. [Owned folder](README.md) · [machine-readable source observations](source.json) · [audit](../../../evidence/audits/evie-audit.json).

## What the primary sources establish

The developer's [Evie Ring app listing](https://apps.apple.com/us/app/evie-ring/id1636846759) identifies Movano Inc and an iOS companion app. The reviewed listing/release notes do not establish a supported native-store publisher/metric mapping or developer API. App-private metrics and a compatible phone are not the same as a documented data-sharing interface.

Search-indexed [official product copy](https://eviering.com/products/evie-ring) describes app/sensor capabilities and iOS/Android compatibility. Direct product/support/security page fetches failed in this audit. A failed fetch does not establish business closure or ongoing service; cached sales copy does not establish current availability. This audit leaves retail/service availability unconfirmed and does not equate Android support with Health Connect.

The official app links to [its developer privacy page](https://support.eviering.com/hc/en-us/articles/20369378690573-Privacy-Policy), which could not be retrieved. That link is not an export entitlement or machine-readable schema. Third-party aggregator/review descriptions are not used as the technical specification for an Evie profile.

The government [AccessGUDID record](https://accessgudid.nlm.nih.gov/devices/00850047602282) identifies a particular EvieMED Ring Size6 Silver kit with DI00850047602282 and catalog EvieMEDKit-6-SFP. This is medical-device label metadata, not a ring communication protocol or SDK. It does not transfer clinical claims to consumer Evie, establish every model, or provide access to measurements.

## Route-by-route requirements

| Route | Current implementation | Requirement before implementation |
| --- | --- | --- |
| Vendor cloud/account | None | Approved auth/token refresh, subject/consent model, endpoints, payloads, history/paging, edits/deletions, rate limits and permitted polling/webhook behavior. |
| Apple HealthKit | No Evie-specific profile | Vendor-confirmed writing behavior or exact publisher/record evidence from an authorized native store, plus expected native type/unit/clock semantics. Never guess bundle IDs or HRV statistics. |
| Android Health Connect | No Evie-specific profile | Same evidence for Android, with actual native record identifiers. Phone compatibility alone is insufficient. |
| CSV/JSON/other export | No reader | Versioned schema or an authorized representative export with columns/units/time zones, missing-value rules, record identity and revisions. No guessed CSV headers. |
| Local BLE/radio | No connector/decoder | Exact model/firmware, pairing/security, GATT characteristics, commands, framing, checksums, scalar/channel layouts, source clocks, notification/backpressure and shutdown contracts. Sensor descriptions do not establish raw PPG/accelerometer access. |
| Clinical EvieMED | No SDK/measurement adapter | Separate approved clinical model/runtime/SDK or interface specification, consent/subject binding, data/log shapes and source timing/units. Consumer app behavior is not substituted. |

There is no `evieDevice`, login helper, polling job or raw-signal getter. No credentials, private endpoint guess, native SDK, background acquisition or placeholder data response is packaged. An access-gated folder in the catalog is a documented gap, not supported hardware.

## Conditional use of existing generic tools

If an application already has authorized native records and can identify their actual publisher and native type, the existing [source observation/predicate workflow](../../../docs/api/HEALTH-ORIGINS.md) can inspect/select those records. It remains a generic store workflow until the relevant source behavior is established:

```js
import { createHealthKit } from 'health-codec/local/health';
import { nativeHealthDevice } from 'health-codec/api/sources/native-health';
import { createHealthApi } from 'health-codec/api';

// chosen.origin.appId and observedMetric come from actual authorized records.
const store = createHealthKit({
  ...nativeOptions,
  originAppIds: [chosen.origin.appId],
});
const observed = createHealthApi({
  source: nativeHealthDevice(store),
}).device('source');
await observed.start({ metrics: [observedMetric] });
```

Use `createHealthConnect` only for an actual Android store source. Keep the host-authorized participant, logical phone store, connection and publisher distinct from physical-ring identity. Do not manufacture an app ID from a brand name. An empty page does not establish denied access or absent device/account history. The canonical store APIs retain typed pages, native kinds/units, source metadata, ordered changes/deletions and scoped cursors; they do not expose an undocumented vendor account or every native SDK field. HealthKit compilation/physical ingestion remain separate acceptance work.

## What happens when a contract becomes available

Add only the documented route in this owned folder. Define its exact expected native I/O and preserve original fields/bytes/clocks alongside common getters. Bind host/user/device scope, permission or login refresh, source identity, resource ownership, cancellation and cleanup explicitly. For cloud access, add bounded allowed polling only after its contract is known. For local streams, retain raw channel/sample layouts and bounded worker/queue behavior. Use the existing source-profile coordinator for confirmed native-store record mappings without making a second page/cursor format.

Validation then requires meaningful protocol/schema fixtures, strict positive/negative consumers, source-specific docs and appropriate worker/transport/package checks. Fake synthetic output is not proof of vendor compatibility. Current access gates remain visible; physical/live-account/model/firmware/platform acceptance stays priority 1, last.

## Audit checks

The structural audit checker verifies the evidence/route records, zero runtime entrypoints/factories, no invented native record map, distinct clinical label scope, and matching canonical work-state mirrors. Generic store tests are not counted as new Evie compatibility tests. The priority queue advances to additional Samsung watch/ring/history work while these contracts remain unavailable.
