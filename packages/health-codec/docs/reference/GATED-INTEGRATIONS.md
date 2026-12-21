# Integrations that require approval

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

**Driver setup** · [Abbott / FreeStyle Libre](../../src/integrations/abbott-libre/README.md) · [Eight Sleep](../../src/integrations/eight-sleep/README.md)

**External resources** · [FreeStyle Libre products](https://www.freestyle.abbott/us-en/home.html) · [Eight Sleep products](https://www.eightsleep.com/)
<!-- end guide navigation -->

These remaining cloud mainstays are intentionally deferred. The owner confirmed on 2026-10-22 that approved developer materials are unavailable and authorized leaving placeholders or omitting these implementations. No keys or tokens belong in this package.

| Integration | Available work | Deferred implementation | Requirement to proceed |
| --- | --- | --- | --- |
| Garmin Business | [Account authorization, identity, permission and deregistration controls](../wearables/GARMIN-BUSINESS.md); separate [Personal adapter](../wearables/GARMIN-PERSONAL.md) | Business sensor feeds, callback payloads and history delivery | Approved program data reference, allowed delivery mode and test account |
| Cronometer | [User-selected export readers](../health-services/CRONOMETER.md) | Partner cloud adapter | Approved partner contract, schemas, authentication and pagination specifications |
| Abbott / FreeStyle Libre | Coverage inventory only | Direct cloud adapter and automated polling | Approved regional developer agreement and documented data/authentication contract |
| Eight Sleep | Coverage inventory only | Direct or permitted broker adapter | Approved integration route, documented data/authentication contract and test access |

Status for all deferred implementations: **implementation requires approval**. They are not advertised as functioning clients and do not return invented data, use unofficial account endpoints or request account passwords. Existing export/account clients above remain available under their documented access conditions.

When access is available, implement the documented native payload models, authentication lifecycle, subject authorization, bounded paging/polling, edits/deletions and rate limits before adding the provider to common device handles. Include sanitized fixtures, public type consumers and a provider guide. Real account validation remains distinct from fixture validation.

The broader backlog is recorded in [the cloud inventory](../../../../docs/cloud-integration-inventory.json). Samsung's native data SDK has a separate distribution approval process; it is not one of these cloud placeholders.

## Movano Evie and separate EvieMED

[The current source/access audit](../wearables/EVIE.md) leaves cloud, phone-store sharing, exports, local BLE and clinical SDK access individually gated. An app listing, phone compatibility, sensor list or medical label is not a usable data contract. No Evie adapter/common handle is implemented. The audit records direct-fetch failures without inferring company closure or current service availability.
