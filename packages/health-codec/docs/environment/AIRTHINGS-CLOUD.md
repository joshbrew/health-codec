# Airthings cloud REST,authorization and polling

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Minimal confidential-host polling](#minimal-confidential-host-polling)
- [Discovery,native tools and common handles](#discoverynative-tools-and-common-handles)
- [Business historical feeds](#business-historical-feeds)
- [Quotas,hosting and remaining boundaries](#quotashosting-and-remaining-boundaries)

</details>
<!-- end guide navigation -->

Priority 10 / Airthings selected software review **3/3 complete**. Consumer and Business REST remain separate optional imports. [Current Publisher/webhooks](AIRTHINGS-PUSH.md) complete the selected push scope; [final source/model review](../../src/integrations/airthings/final-source.json) records contract gaps. Physical/live acceptance remains priority 1, last.

| Entry | Supported scope |
| --- | --- |
| `health-codec/cloud/airthings-consumer` | Current account-scoped API:memberships, devices, latest sensor pages and read-only Renew state; client credentials; selected polling |
| `health-codec/cloud/airthings-business` | 26 native GET routes, 51 reachable expected schemas, client credentials, documented refresh-token rotation and selected latest/history feeds |
| `health-codec/local/airthings` | Four Wave current models, optional packed diagnostics and passive metadata |
| `health-codec/local/airthings/atom` | Wave Enhance EU/US and Corentium Home2 latest/connectivity |

The cloud entries import no BLE, Atom, MQTT client, Node server, SQLite, Python or native acquisition backend. Business route tables do not enter a Consumer-only bundle. Low-rate JSON parsing is bounded; there is no per-device worker or background loop at construction. Choose the existing optional worker/server/store when your application needs it.

## Minimal confidential-host polling

```ts
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node'; // explicit optional Node host
import {
  fetchAirthingsCredentials,
  createAirthingsConsumerProvider,
} from 'health-codec/cloud/airthings-consumer';

const clientCredentials = { clientId, clientSecret }; // host secret manager
const credential = await fetchAirthingsCredentials(
  'consumer',
  clientCredentials,
);
const provider = createAirthingsConsumerProvider({
  accountId: verifiedAirthingsAccountId,
  serialNumbers: selectedSerialNumbers,
  clientCredentials,
});
const store = await createNodeCloudStore({
  path: hostDbPath,
  encryptionKey: hostEncryptionKey,
});
const engine = createCloudEngine({
  providers: [provider],
  store,
  authorize: authorizeHostPrincipal,
});
await engine.link({
  principalId: ownerId,
  target: {
    id: localConnectionId,
    providerId: 'airthings-consumer',
    environment: 'production',
    ownerId,
    targetUserId,
    providerUserId: verifiedAirthingsAccountId,
  },
  credential,
});
await engine.schedule({
  principalId: ownerId,
  accountId: localConnectionId,
  metric: 'current',
  everyMs: 900000,
});
engine.start();
// On shutdown:
await engine.stop();
await store.close();
```

`accountId` in provider configuration is the upstream Airthings membership. `target.id` is your local connection; `ownerId` and `targetUserId` are host-authorized app identities. Membership is verified through the token's native `/v1/accounts` response before linking, and again after renewal. A caller label cannot grant account access. Do not infer patient identity from account membership or device serials.

Consumer API credentials are created in the manufacturer's My Applications workflow. Its documented grant is `client_credentials`, JSON body, scope `read:device:current_values`, at `https://accounts-api.airthings.com/v1/token`. No refresh token is issued; the provider requests another grant on expiry/401 through the canonical coordinator. Business uses `read:device`. Tokens, client secrets and refresh credentials never appear in readings or public status. Keep confidential grants on a trusted host, not in browser/watch/app bundles.

`fetchAirthingsCredentials` performs one explicit fixed-origin request, with 10s default deadline, 32 KiB reply limit, no redirects/cookies/retries, and sanitized errors. Inject `fetch`, `signal`, `clock` or `timeoutMs` when needed. Initial bootstrap is a single host operation; subsequent token requests, membership checks and sensor pages share engine quotas. `createAirthingsAuth(mode,credentials)` offers the same grant/renew operations through an existing bounded `CloudContext.request`. Business refresh-token rotation requires the newly returned refresh token; M2M does not fabricate a sentinel refresh token.

The coordinator's `refreshWithoutToken:true` is an explicit trusted-provider capability requiring an OAuth renewal implementation. Default OAuth providers still require a refresh token, and interrupted refresh intent remains fail-closed. `CloudTypedProvider.fetchPage` now types its actual required `metric` and `cursor` arguments. Existing encrypted-store, authorization, rotation-before-verification, quota, backoff and generation fencing remain canonical.

## Discovery,native tools and common handles

```ts
import {
  createAirthingsConsumerClient,
  airthingsConsumerDevice,
} from 'health-codec/cloud/airthings-consumer';
import { createHealthApi } from 'health-codec/api';

const discovery = createAirthingsConsumerClient({
  request: authorizedBoundedRequest,
  accessToken: hostTokenSource,
});
const memberships = await discovery.accounts(); // no account required yet
// Host/user chooses an authorized membership,then pins it:
const native = createAirthingsConsumerClient({
  request: authorizedBoundedRequest,
  accessToken: hostTokenSource,
  accountId,
});
const devices = await native.devices();
const room = createHealthApi({
  room: airthingsConsumerDevice(native, serialNumber, {
    temperature: observedTemperatureSensorType,
    pressure: observedPressureSensorType,
  }),
}).device('room');
await room.start();
const temperature = await room.getTemperature();
await room.api.sensors({
  sn: [serialNumber],
  pageNumber: 1,
  unit: 'metric',
});
await room.disconnect();
```

Discovery-only clients expose only `accounts()` in both runtime and hints. Selected clients pin the upstream account; query callers cannot replace it or use deprecated account aliases. `accessToken` accepts a string or host-owned function returning the current token. This stateless client owns neither credential persistence nor scheduling. `request` must be your existing bounded, origin-scoped authorized transport; provider jobs supply the canonical engine transport automatically.

Consumer sensorType is a free string in the schema. Common ambient getters therefore require host-observed temperature/pressure type bindings, not guessed names. Selected native sensor objects retain their own value/unit and full fields; null sensor entries, absent fields, zero battery/value and native `recorded:null` remain distinct in the full raw response. A missing selected sensor returns `present:false`. Construction/setup does not fetch a sensor page. `.api` exposes the native tools directly; there is no `.specific` alias.

Business common handles are `airthingsBusinessDevice(client,serialNumber)`:profile/devices, temperature and pressure, with all 26 native methods on `.api`. Common temperature/pressure requests explicitly select native Celsius/hPa; the library performs no hidden conversion. A model lacking those fields returns an absent descriptor. Native methods still expose explicit unit choices and every other published data field.

| Business native methods | Coverage |
| --- | --- |
| `accounts`, `organizations` | Native membership/organization metadata |
| `devices`, `device`, `segments`, `segment`, `locations`, `location` | Device capabilities, measurement placement and location metadata |
| `latestSamples`, `latestBattery`, `locationLatestSamples` | Latest device/location values and battery |
| `samples`, `hourlyRadon`, `mold`, `virusRisk`, `occupancy`, `ventilation`, `battery` | Device histories/logs with native cursors and query bounds |
| `segmentSamples`, `segmentHourlyRadon`, `segmentMold`, `segmentVirusRisk`, `segmentOccupancy`, `segmentVentilation` | Measurement-segment histories |
| `thresholdBreaches`, `webhooks` | Read-only breach/configuration logs; webhook headers/URLs may be sensitive, so they are never auto-polled or exposed by common handles |

All operation parameter/result shapes derive from the pinned read-only contract. Native optional/required fields, nullable parallel arrays, enums, units and timestamps stay source-specific. Unknown extensions are retained. Types describe expected output, not full runtime schema validation. Transport and feed boundaries validate bounded JSON, critical membership/device/page metadata and checkpoint state. `generate-airthings-business.mjs --check` verifies offline regeneration; no runtime schema/compiler package is loaded.

## Business historical feeds

```ts
import { createAirthingsBusinessProvider } from 'health-codec/cloud/airthings-business';

const provider = createAirthingsBusinessProvider({
  accountId,
  clientCredentials,
  feeds: [
    { metric: 'room', serialNumber, collection: 'latestSamples' },
    {
      metric: 'radon',
      serialNumber,
      collection: 'hourlyRadon',
      historyStartMs,
      windowMs: 86400000,
    },
  ],
});
// Register with the same engine. Use providerId:'airthings-business',then schedule each chosen metric.
```

Each job requests one native page. History advances through explicit windows anchored to the cycle's initial wall clock, so successive jobs do not chase a moving end time. Default window/overlap is one day; overlap rechecks corrected snapshots. Native cursor hashes detect loops. Checkpoints bind configuration, local account, owner, target, upstream membership and metric. Different users, units, selections or feeds cannot silently reuse a checkpoint.

Default cycle limit is 100 pages, configurable 1–1000. Configure a sensible history start/window for longer backfills; an exhausted bound fails visibly rather than claiming complete coverage. Native `pageSize:5000` has endpoint-specific meaning, including days/hours for some histories, not universally5000 samples. Battery history exposes a native battery envelope without a response cursor; no extra pagination capability is inferred. Native epoch query values are passed through; ISO8601 query bounds are also accepted. Returned sample times/parallel arrays remain untouched, including nulls and uneven or sparse source fields.

Archives contain the complete native response plus request/source labels. Content-based IDs deduplicate identical snapshots; changed native content produces another record. Sensor timestamps are not replaced by host receipt time. Consumer pages contain latest snapshots only, so archiving begins with polling; it does not backfill unpublished Consumer history. Returned radon averages are aggregates, not raw hourly acquisition.

## Quotas,hosting and remaining boundaries

Consumer shares120 requests/hour across accounts/devices/sensors/control reads. Default polling is 15 minutes, minimum host policy1 minute. Selected serial list is capped50, matching the page maximum. Business defaults conservatively to 5000/hour and 2000/5 minutes; its IP quota is shared beyond one app, so a deployment sharing an egress IP must coordinate that budget. The host may tighten app quotas. Canonical response-byte/request/job limits and 429/Retry-After handling remain active. Custom Consumer `X-RateLimit-Retry-After` is treated as relative seconds per its header description, not as a fabricated acquisition clock.

The existing optional authenticated server can expose common request/response handles or fixed read-only native commands. Pin owner, account, serial and bounds in the host definition. The example `health-codec-node/tests/airthings-cloud-server-fixture.mjs` permits a fixed Business history query and denies control. No arbitrary native method/GATT command is remotely exposed by default.

Known contract gaps:Consumer OpenAPI describes a Renew PUT while its current authorization page says read-only/no writing; this package exposes only reported state. Its unresolved response reference is typed from five explicitly documented variants. The Business schema contains `//v1/thresholds`; we do not guess a corrected URL. Business authorization-code callback/state/PKCE policy remains with the host's approved integration; documented token rotation can be used after that flow. No unsupported PKCE downgrade is invented.

[Current MQTT Publisher and webhook host adapters](AIRTHINGS-PUSH.md) are implemented in their own optional entry. The manufacturer retired its hosted MQTT broker after September 2026; its endpoint and payload are not reimplemented. Native producer units/clocks remain distinct from REST/BLE.

[Cloud source matrix](../../src/integrations/airthings/cloud/source.json), [current audit](../../evidence/audits/airthings-audit.json), [previous local audit](../../evidence/audits/airthings-local-audit.json), and [shared renewal change](../../evidence/audits/cloud-renewal-audit.json) record exact scope. Manufacturer primary references include the [Consumer specification](https://consumer-api.airthings.com/openapi.yaml), [authorization](https://consumer-api-doc.airthings.com/docs/api/authorization), [quota](https://consumer-api-doc.airthings.com/docs/api/rate-limit), and [Business specification](https://ext-api.airthings.com/v1/api-docs/business). Software fixtures are not live-account or physical acceptance.
