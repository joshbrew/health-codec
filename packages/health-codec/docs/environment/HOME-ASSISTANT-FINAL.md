# Home Assistant final route review

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

<img src="../../assets/icons/websocket.svg" width="22" height="22" alt="WebSocket / HTTP"> **Selected read baseline3/3 implemented.** [Live setup](HOME-ASSISTANT.md),[HTTP/history/auth setup](HOME-ASSISTANT-REST.md),[machine-readable route and permission matrix](../../src/integrations/home-assistant/final-source.json). Next:ESPHome. Actual HA/accounts/devices and production deployment acceptance stay priority1,last.

| Choose | Workflow | Native access | Common data |
| --- | --- | --- | --- |
| `health-codec/local/home-assistant` | Start, authenticate, optionally pin HA user, subscribe to selected entities; cached getters and push streams | `.api.connection()` plus full inferred `.socket` | HA value projection with native observation/frame; streams mark cache replay and preserve per-entity receipts |
| `health-codec/local/home-assistant/rest` | Start with token/provider, status probe; explicit current/history/logbook calls, then disconnect | `.api.connection().client` plus full inferred `.fetch`; separate explicit auth helper | Current native state or history records, with owned bytes, text, parsed JSON and fixed source labels |

Select only the route you need. Both factories use the canonical common `createHealthApi` lifecycle/result/grouping and `.api` vocabulary; startup and data shapes differ because the protocols differ. Only bound sensor getters are typed. No backend, HA installation, SDK, cloud coordinator, radio, server or other device implementation is downloaded. The existing Node worker is optional. Neither route installs a hidden poller, reconnect, heartbeat or token-refresh loop. The host can use the native tools when source-specific behavior is required.

This baseline reads entity states and native histories; it does not decode every vendor device behind HA or promise physical waveform/clinical meanings. Native unit text, clock representations, null/zero/omission, unknown/unavailable values and extensions remain visible. REST services are an array; the WebSocket service catalog is an object. Full Recorder rows lack the current-state context/last_reported fields; compact rows can omit entity/attributes/last_updated. No common wrapper fabricates those missing fields.

## Permission and ownership review

The native current/subscription/history implementations check the HA user's read policy. The reviewed REST logbook view follows a different path:it does not carry the request principal through the history-style entity permission filter. The host must approve logbook/entity/context disclosure before exposing it. A fixed entity selection prevents request retargeting; it does not grant access rights. Source `targetUserId` is an app participant label. HA context user IDs describe native provenance; neither is proof of a patient's identity or ownership. The source matrix links the exact reviewed code and [official permission model](https://contributors.home-assistant.io/core/internals/permissions/).

Use `expectedUserId` on the live route when an HA-principal pin is required. REST does not invent an HTTP equivalent; use an explicit authorized principal check in your host and bind the credential provider to that account/server. Logbook context may name another entity, user or automation. Context-only REST queries require explicit `allowContextLogbook:true` and exclude entity filters; common `getEvents` keeps its entity fence. Broad native `getStates`, config/catalog tools and original socket/fetch are privileged host operations. They are not automatically registered as arbitrary remote commands. Auth responses contain secrets and remain in the host credential flow. Callback/state/PKCE generation and verification, consent, persistence and single-flight renewal stay with the host.

## Final hardening

Direct native callbacks now accept an optional typed synchronous `filter`, which runs before asynchronous push credit is charged. The common bridge uses it automatically. Unrelated entity changes still update the native selected cache while a reader is held; they cannot exhaust that reader's credits. The existing bounded callback runtime and awaited consumer behavior remain shared.

```ts
const connection = await connectHomeAssistant(options, {
  filter: (batch) =>
    batch.observations.some((o) => o.entityId === selectedEntity),
  push: (batch) => pipeline.consume(batch),
  fail: (error) => pipeline.sourceFailed(error.code),
});
// Initial state is available through connection.snapshot();push receives later changes.
await connection.close();
```

Filter predicates affect delivery only, not source selection or authorization. Callback shapes/accessors are checked before credential lookup/I/O. Explicit null context IDs reject transactionally instead of borrowing an older ID; parent/user nulls remain native clears.

HTTP now uses one geometrically grown response buffer, then exposes exact owned bytes. Tiny chunks no longer create an allocation list proportional to the number of chunks. A fixed 131,072 body-read-step budget bounds even a zero-byte producer. Periodic monotonic deadline checks handle a host stream that resolves only through microtasks, where ordinary timer tasks can otherwise be starved. These limits complement the response-byte/JSON/request bounds. Native signal types are checked before accessing `aborted`. REST close publishes its cleanup promise before dispatching abort, so reentrant host listeners observe the same receipt. Compact Recorder rows cannot carry known full-state fields without their identifying entity. Unknown extensions remain raw.

The selected WebSocket graph is 40,228 bytes/three modules; REST/auth is 32,959 bytes/two modules. Each retains its own protocol/error tools and imports only its shared common API pieces. No other device/backend is forced. Declaration hints retain concrete native socket/fetch methods, callback predicates and full/compact expected shapes. Original `.api` access remains canonical.

## Deployment and acceptance

Use fixed authorized TLS endpoints and host secret providers. Plaintext is an explicit local-network choice. REST disables redirects, cookies, cache and referrers; the injected host fetch must honor that policy. Browser CORS/preflight, CSP, mixed-content/private-network restrictions and WebSocket Origin/TLS behavior still belong to the chosen deployment. Node/browser workers can isolate acquisition using the same definitions; the library does not start a proxy, install a server or choose an authentication/sharing policy.

Disconnect owns the selected acquisition, not a shared account. It stops callbacks or HTTP jobs and returns a bounded receipt. Forced receipts identify unconfirmed native closure or unresolved host work; they are not a promise that an uncooperative backend stopped physically. Native auth revocation is a separate explicit action. Request failures stay sanitized and do not trigger a silent retry or credential fallback.

68 focused checks include11 final-review regressions and 57 existing live/REST checks. Strict public/installed/native type hints, actual Node/browser-worker protocol peers, authenticated worker HTTP, core-only offline install and selected bundle/package proofs are recorded in [the audit](../../evidence/audits/home-assistant-audit.json). The previous increments are preserved as evidence snapshots. Real HA principals/device bindings, server versions, production TLS/CORS/Origin/private-network policy, actual token/storage behavior and sustained throughput/recovery remain the priority 1 acceptance work. The selected implementation is complete; service actuation/admin commands, arbitrary vendor endpoints and every device protocol are outside this read baseline.
