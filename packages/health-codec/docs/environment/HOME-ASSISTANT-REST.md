# Home Assistant REST and auth

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Native tools and shapes](#native-tools-and-shapes)
- [Recorder history](#recorder-history)
- [Logbook and authorization](#logbook-and-authorization)
- [Explicit native auth](#explicit-native-auth)
- [Transport,limits and deployment](#transportlimits-and-deployment)
- [Evidence and next step](#evidence-and-next-step)

</details>
<!-- end guide navigation -->

<img src="../../assets/icons/websocket.svg" width="22" height="22" alt="Optional HTTP protocol route"> <img src="../../assets/icons/typescript.svg" width="22" height="22" alt="Typed JavaScript"> Priority10 / **Home Assistant selected review3/3 complete**;[final route/permission/deployment review](HOME-ASSISTANT-FINAL.md). The separate `health-codec/local/home-assistant/rest` import provides native HTTP current/history/logbook reads and explicit login-token grants. It loads neither the [WebSocket adapter](HOME-ASSISTANT.md) nor a server,SDK,callback bridge,cloud coordinator or automatic poller. Use browser/worker or Node22+ native fetch,or inject only your selected host fetch implementation.

```ts
import { createHealthApi } from 'health-codec/api';
import { homeAssistantRestDevice } from 'health-codec/local/home-assistant/rest';

const home = createHealthApi({
  home: homeAssistantRestDevice(
    {
      heartRate: 'sensor.alice_heart_rate',
      sleep: 'sensor.alice_sleep',
    },
    { url: 'https://ha.example', targetUserId, connectionId },
  ),
}).device('home');

await home.start({ accessToken: () => credentials.validAccessToken() });
const current = await home.getHeartRate();
const history = await home.getHeartRate({
  mode: 'history',
  start: '2026-10-01T00:00:00.000000+02:00',
  end: '2026-10-02T00:00:00.000000+02:00',
  minimalResponse: true,
});
if (history.status === 'ok') {
  console.log(history.data.heartRate, history.raw);
}
await home.disconnect();
```

The host selects semantics and authorizes participant/entity mappings. A sleep-labelled HA entity remains that entity's state/attributes/history; this adapter does not infer sleep stages, durations or medical meaning. Only mapped getters plus `getProfile`/`getEvents` are typed. `getData` uses the same canonical grouping. The getter result is discriminated by `data.<metric>.kind`:current has `record`; history has `records`. State text, units and native attributes are retained, including zero, null, unknown, unavailable and extensions. No all-device schema is imposed. A current404 is a typed `not-found` source error, not an invented zero, unavailable state or permissions diagnosis.

Setup is inert until called. Missing credentials yield `action-required` token guidance. Starting probes only `/api/` with the fixed token/provider, then owns an HTTP session. Providing both configured and setup credentials rejects; remote setup cannot change the fixed server or selected entities. Providers are evaluated for each explicit request, so a host can renew centrally without rebuilding a handle. `.disconnect()` cancels acquisition; it never revokes credentials. Getters make one requested read, with no background collection or cache. This HTTP definition advertises no streams:use the live adapter for push, or your explicitly selected scheduler for polling.

## Native tools and shapes

`home.api.connection().client` exposes these expected native methods. `createHomeAssistantRestClient(options)` provides the same tools directly without the common lifecycle. Every method returns `{data,raw}`. `raw` contains an owned `Uint8Array` of response bytes, decoded text, original parsed `message`, HTTP status, host `receivedTimeMs`, retained-byte accounting and fixed `source` labels. Unknown JSON fields remain accessible on the original object/text/bytes. No credential header is returned. `source.targetUserId` is a host label, not an authenticated HA principal or patient association.

| Method | Native route/output |
| --- | --- |
| `status()` | `/api/`; native message object |
| `getConfig()` | `/api/config`; units, timezone, components, version and permission-visible location fields |
| `coreState()` | `/api/core/state`; core state and recorder migration flags |
| `components()` | `/api/components`; component names |
| `getStates()` | `/api/states`; all native permission-visible current state objects, an explicit broad native read |
| `getState(entityId)` | One entity from the client's fixed selection; native state/attributes/context/ISO clocks |
| `getServices()` | Native **array** of `{domain,services}` descriptions/fields/selectors; different from the WebSocket object catalog |
| `events()` | Native event-listener names/counts, not the event bus or historical logbook |
| `history(query)` | Per-entity arrays of native Recorder rows; typed compact/full distinction |
| `logbook(query)` | Native ISO-`when` entries and related context provenance |
| `close()` | Bounded acquisition cleanup receipt |

`client.fetch` retains the complete inferred original host-fetch type. Calling it directly is a privileged native escape hatch; the host owns URLs, authorization and cleanup for those calls. Native tools are reads; service calls, state writes, event firing, templates, admin error-log downloads, camera/calendar or integration-specific endpoints are outside this selected table. The adapter does not claim all installed HA integrations or every device protocol. It can expose their authorized entity states/history when the host binds them.

## Recorder history

Pass both `start` and `end`, with an explicit `Z` or offset. Calendar validity, ordering and a maximum 31-day window are checked; the exact text is sent without offset/fraction reserialization. Ordering retains up to nine fractional digits locally; this does not promise nanosecond precision from Home Assistant or its recorder/database. A longer acquisition should use host-selected bounded windows. The native endpoint has no cursor/page contract; this adapter does not fabricate one, merge overlapping windows, deduplicate readings or silently shorten a response.

The client fixes1..256 entity IDs. A history query may select a nonempty subset with `entityIds`; common getters always select their bound entity. Each response group must have a consistent selected entity and the first identifying full row; foreign or duplicate groups reject. No returned group means no records, not a fabricated placeholder. Recorder retention/exclusion, permissions, future ranges, device reporting and native significant-change filtering can all affect results.

`minimalResponse:true` permits intermediate rows containing only `state` and `last_changed`; the types expose missing `entity_id`, `attributes` and `last_updated`. Full Recorder rows expose those fields and `last_updated`, but the reviewed serializer does **not** emit current-state `context` or `last_reported`. Do not copy a unit, context or attributes from an earlier row and call it native data. `noAttributes:true` requests attribute suppression; full rows can retain an empty attributes object. False flags are omitted because these native flags are presence-based. `skipInitialState:true` sends its presence flag; false does not. `significantChangesOnly:false` explicitly sends `significant_changes_only=0`; otherwise native defaults/explicit true apply. Even compact mode can return full rows for domains that need attributes.

Native returned ISO text remains authoritative. The host receipt clock is separate and preserves zero; it is not a substitute measurement time. Raw response bytes/text and compact records remain intact. No scalar conversion or missing-field expansion is applied by the REST common projection.

## Logbook and authorization

`home.getEvents({start,end})` reads logbook for the fixed selected entities. `home.getProfile()` explicitly reads native configuration; it is different from the live adapter's selected-cache profile. Logbook is a human-readable event view; continuous sensors can intentionally be omitted, so use Recorder history for measurements. Entries keep nullable names/messages, attributes, ISO `when`, and context user/entity/service/event/source fields. Context can refer to another automation/entity; it is provenance, not a newly authorized sensor reading. Known primary entity IDs are checked against the query selection. Native entries without an entity ID remain such.

`client.logbook({start,end,contextId})` is available only when the host constructed the client with `allowContextLogbook:true`. It uses the native context filter and cannot combine `entityIds`. Common `getEvents` never accepts this broader query. Both bounds are always explicit; the native local-day/period defaults are not used. Entity filters and `targetUserId` do not establish access rights. In particular, the reviewed REST logbook view does not receive the permission-filtered principal in the same way the history view does. Authorize the HA account and the selected entity/context disclosure in your host before exposing these tools to clients. For a verified HA user-ID pin, perform an explicit authorized WebSocket `auth/current_user` check with that credential; there is no invented HTTP principal endpoint here.

## Explicit native auth

```ts
import { createHomeAssistantAuthClient } from 'health-codec/local/home-assistant/rest';

const auth = createHomeAssistantAuthClient({ url: 'https://ha.example' });
const loginUrl = auth.authorizationUrl({
  clientId,
  redirectUri,
  state: hostRandomState,
  codeChallenge: hostS256Challenge,
});
// Host navigates,checks the returned state/server/consent,and retrieves code.
const initial = await auth.exchangeCode({
  clientId,
  code,
  codeVerifier: hostVerifier,
});
await credentialVault.store(initial.data);
const renewed = await auth.refresh({
  clientId,
  refreshToken: initial.data.refresh_token,
});
// Host atomically updates access token/expiry;retain the existing refresh token.
await credentialVault.updateAccess(renewed.data);
await auth.revoke({ refreshToken: initial.data.refresh_token }); // explicit logout
await auth.close();
```

The auth helper uses the same fixed base/prefix and bounded HTTP transport. `authorizationUrl` builds a URL; it does not open a window or claim callback verification. S256 challenge and RFC7636 verifier formats are checked. The host generates cryptographically unpredictable state/PKCE values, binds them to the selected server, validates callback state and consent, chooses/declares its redirect URI and stores secrets. The exact client-ID string is sent; there is no client-secret registration invented here. Code exchange supports the native optional verifier; use it whenever the host initiated a challenge. Refresh responses do not promise a rotated `refresh_token`, and the types prevent assuming one. Native access/refresh credentials are intentionally returned only by auth methods; their raw responses contain secrets and belong in the host credential flow, not sensor logs, URLs, public sharing or the remote demo API. A single-flight host token provider can call `auth.refresh` when needed, commit credentials atomically and serve requests; the library starts no refresh timer or automatic401 retry.

The helper uses current `/auth/revoke` with `token` form data; no earlier `action=revoke` alias is added. An empty200 does not prove a token existed. Revoke affects the refresh token and its grants; ordinary close does not log out. Grant failures expose sanitized status/code, not upstream descriptions or credentials. Auth result objects/bytes remain exact and are deliberately separate from sensor source labels.

## Transport,limits and deployment

URLs are fixed HTTP(S) bases, optionally ending `/api/`, with a prefix retained. Userinfo, query credentials and fragments reject. HTTPS is default; plaintext requires explicit `allowInsecureLocal:true` and a private/loopback/`.local` destination. Requests use `redirect:'error'`, `credentials:'omit'`, `cache:'no-store'` and no referrer. An injected fetch must honor those settings and cancellation; substituted final URLs or reported redirects reject. Tokens use Authorization Bearer only for reads; auth grants use explicit form POSTs without Bearer. No cookies/client sessions are forwarded. Browser CORS/preflight, CSP, mixed-content, private-network access and deployment TLS are host/platform requirements; use an authorized server/gateway when browser access is unavailable. No proxy or optional backend is automatically downloaded.

Defaults:four pending requests (max 32), 4 MiB per response (max 32 MiB), 131,072 JSON nodes/body read steps and 24 nested levels, 10s token/fetch/body deadline, 2s close deadline. Configure `maxPendingRequests`, `maxResponseBytes`, `operationTimeoutMs`, `closeTimeoutMs`. Both declared Content-Length and actual streamed bytes are bounded; UTF8/JSON and known native shapes are validated. History windows are bounded separately. One geometrically grown buffer owns response bytes, including host-fetch subviews; no per-chunk allocation list is retained. The body read-step budget and periodic monotonic deadline checks also bound a zero-byte or microtask-only producer. Retained-byte estimates include parsed nodes/strings. The request slot covers credential lookup, fetch and body parsing. There is no idle timer or unbounded request queue.

Lifetime/request abort or deadline closes the selected acquisition and cancels outstanding jobs. Close awaits owned jobs to its deadline and returns `{forced,pendingRequests}`. A host token provider/fetch that ignores abort cannot keep the caller waiting indefinitely; late credentials never initiate a request, and late responses are discarded. A forced receipt reports unresolved host work; it does not claim the host operation was physically stopped. HTTP errors preserve status, never raw provider text, and do not trigger retries or hidden renewal. `HomeAssistantRestError` is the canonical error for this HTTP entry; the separate WebSocket protocol has its own existing error class. Neither route is loaded to resolve the other's errors.

The existing authenticated `health-codec-node` worker can host this definition with a fixed server credential provider. It is an optional host dependency. The canonical wire carries raw bytes and native shapes; only explicitly allowed commands are exposed. Auth grant/revoke tools are not automatically registered as remote commands. [Node guide](../../../health-codec-node/README.md).

## Evidence and next step

[REST source review](../../src/integrations/home-assistant/rest-source.json) pins Core2026.10.0 API, Recorder history/logbook serializers and auth grants, alongside the official REST/auth documentation. The implementation is independent; no HA Python/source/SDK/backend is redistributed. [Audit](../../evidence/audits/home-assistant-audit.json) records the focused suite, strict consumer/installed hints, actual Node/browser-worker loopback HTTP peer, authenticated server worker, offline core-only install and a32,959-byte/two-module REST selection. Final callback/HTTP hardening is documented in the final review. These are software proofs against independent peers, not live HA/medical-device/account certification. Step 3 completes the final source, permissions, identity, deployment and route matrix; next:ESPHome. Actual accounts, HA versions, device semantics, TLS/CORS and sustained acquisition remain priority 1, last.
