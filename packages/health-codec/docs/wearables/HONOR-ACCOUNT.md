# HONOR accounts and polling

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Select only the account pipeline you use](#select-only-the-account-pipeline-you-use)
- [Account lifecycle and exact native contracts](#account-lifecycle-and-exact-native-contracts)
- [Feeds, checkpoints and native data](#feeds-checkpoints-and-native-data)
- [Disconnect, revocation and acceptance](#disconnect-revocation-and-acceptance)

</details>
<!-- end guide navigation -->

Selected HONOR review **3/3 complete**, overall partial/gated. This account pipeline supplies confidential login/refresh/verification and native-query polling over the existing read layer. The [final row/model/access review](HONOR-FINAL.md) records typed row projections and native SDK/store/export/push gates. Production app approval and live account/device acceptance remain separate.

## Select only the account pipeline you use

```ts
import { createCloudEngine } from 'health-codec/cloud';
import { createHonorProvider } from 'health-codec/cloud/honor/account';

const honor = createHonorProvider({
  appId: secrets.appId,
  clientSecret: secrets.accountSecret, // confidential OAuth
  secretId: secrets.healthSigningSecret, // Health Kit request signing
  redirectUri: 'https://your-host.example/honor/callback',
  scopes: ['https://www.hihonor.com/healthkit/heartrate.read'],
  historyStartMs: approvedAccountHistoryFloor,
  feeds: [{ metric: 'heartRate', kind: 'samples', dataType: 'HEART_RATE' }],
  rate: approvedHostRequestBudget,
});
const engine = createCloudEngine({ providers: [honor], store, authorize });
// store and authorize are your existing encrypted store and ownership policy.
const { authorizationUrl } = await engine.beginAuthorization({
  principalId: signedInUser.id,
  target: {
    id: accountId,
    providerId: 'honor',
    ownerId,
    targetUserId,
    environment: 'production',
  },
});
// Send the user to authorizationUrl. In the signed-in callback:
await engine.completeAuthorization({
  principalId: signedInUser.id,
  providerId: 'honor',
  state: callback.state,
  code: callback.code,
});
await engine.schedule({
  principalId: signedInUser.id,
  accountId,
  metric: 'heartRate',
  everyMs: 15 * 60_000,
});
engine.start(); // Explicitly starts the existing scheduler, once for all accounts.
const page = await engine.read({
  principalId: signedInUser.id,
  accountId,
  metric: 'heartRate',
});
// page.records[].data is HONOR's original successful JSON envelope.
// On shutdown: await engine.stop(); await store.close();
```

This example's `secrets`, `store`, `authorize`, approved budget/floor and callback bindings are host-owned values, not hidden library helpers. Only your authenticated host chooses owner, participant and account. Never accept those bindings or a whole credential/context from a public callback body. An optional expected HONOR `providerUserId` can pin a known `openId`; otherwise token introspection establishes it. User-facing status/account records do not contain app secrets, tokens or private provider metadata.

The existing optional `health-codec/cloud/node` encrypted worker store can supply `store` on Node; any conforming host store may be used. Selecting `health-codec/cloud/honor/account` imports no Node store, HTTP gateway, native SDK, mobile SDK or other vendor. The separate `health-codec/cloud/honor` entry remains sufficient for read-only host-configured common getters. The account adapter uses that one read implementation, not a fork. CPU and HTTP work can run in a host worker; this package does not require another worker or polling server. A module-worker proof uses synthetic credentials only; production app secrets belong exclusively in a trusted host.

`authorize` must check each principal/action against the account owner and target participant, including background `sync` calls where there is no interactive principal. The engine checks again before committing. HTTP/socket handlers should call these existing request/response methods after authenticating the host session. They must not expose low-level OAuth exchange, `tokenInfo`, refresh, context, or token/signing fields as public request handles.

## Account lifecycle and exact native contracts

The account host is `https://hnoauth-login.cloud.honor.com`. Authorization uses `/oauth2/v3/authorize`, `response_type=code`, the registered `client_id` and exact normalized redirect, space-separated scopes including `openid`, `access_type=offline` and engine-generated state. The engine persists one-use state bound to principal/provider/target/redirect and reconnect generation. A completed callback cannot be replayed. Health read hosts remain the separate original HONOR production/test hosts.

The public confidential authorize/code-exchange references do not specify PKCE parameters or S256 enforcement. This adapter explicitly records that limitation and requires a server secret; it does not first attempt PKCE and then downgrade. No unsupported public-client/implicit login or arbitrary OAuth endpoint override is offered. Follow the exact approved app contract if HONOR provides a different supported flow later. ID Tokens returned by token exchange are not decoded/trusted as identity proofs; app/subject/scopes are checked using the documented introspection endpoint.

| Host tool from `createHonorOAuth(options)` | Native operation and expected result |
| --- | --- |
| `.config` | Secret-free engine authorization configuration |
| `.exchange(ctx)` | POST `/oauth2/v3/token`: `grant_type=authorization_code`, `code`, `redirect_uri`, `client_id`, `client_secret`; returns canonical private `CloudCredential` after token/app/subject/grant checks |
| `.refresh(ctx)` | POST `/oauth2/v3/token`: `grant_type=refresh_token`, `refresh_token`, `client_id`, `client_secret`; returns replacement `CloudCredential` without introspecting before persistence |
| `.tokenInfo(ctx,accessToken)` | POST `/rest.php?nsp_svc=hihonor.oauth2.user.getTokenInfo`: `access_token`, `open_id=OPENID`; returns native `CloudResponse<HonorTokenInfo>` with `open_id`, `scope`, optional `union_id`, `expire_in`, `client_id` |
| `.verify(ctx)` | Checks token info against configured app/ceiling, expected subject and supplied credential grants; returns canonical verified identity/scopes |
| `.revoke(ctx)` | POST `/oauth2/v3/revoke`: `token=<AT>` only; verifies ownership binding first, expects `{}` and invalidates this cached token. Remote AT/RT pair revocation is distinct from local disconnect |

Native token response fields are typed as `HonorTokenResult`: `access_token`, `expires_in`, optional `refresh_token`/`id_token`, `scope`, `token_type:'Bearer'`, with unknown extensions. Token expiry never gets a fabricated default. Initial exchange takes the smaller token/introspection TTL. Already JSON-decoded token/code strings are form-encoded once; do not manually re-escape them. Literal backslashes are rejected instead of silently modifying a secret.

Token verification follows HONOR's caching guidance: one successful introspection per access token within this OAuth instance, cached until its original expiry, with concurrent calls coalesced. Callers receive private copies so native-tool mutation cannot rewrite future verification. `expire_in` in a cached native result is the original response, not a recomputed TTL. The default cache holds at most 128 tokens (`maxCachedTokens`: 1–4096), never evicts a still-valid token and reports capacity explicitly. Each cached response is additionally capped at 64 KiB including headers, independently of the host's transport byte budget. Failed introspections may retry. Cache keys are SHA-256 digests and never public diagnostics. Expired entries are pruned when adding another token. The cache is process-local; a restarted host instance verifies again. Reuse one provider per app/engine instead of rebuilding it for each request.

Rotating refresh tokens are saved by the existing engine **before another network call**. Subsequent app/subject verification may narrow grants but cannot widen them. If that verification receives 429, durable `verificationPending` resumes later with the saved grant and does not spend another refresh token. Omitted refresh tokens retain the previous one. A native health `10012` maps to the engine's single refresh/retry path; a second failure requires reauthorization. Existing engine HTTP failure/rate/deadline policy remains authoritative, including its conservative handling of ambiguous failed refreshes. Lowercase bounded `nsp_status` is now retained by the transport; HONOR's expired/forbidden introspection headers cannot disappear while a body appears successful. No cookies or unrelated headers are forwarded to callers.

## Feeds, checkpoints and native data

`feeds` selects only what this host needs. Metric names are host-facing keys; kinds/selectors remain HONOR-specific:

| Kind | Selection | Stored body type |
| --- | --- | --- |
| `samples` | `dataType`: one of the nine sample selectors | `HonorResult<HonorSampleData>` |
| `statistics` | `dataTypes`: selected daily statistic types | `HonorResult<HonorStatisticData>` |
| `health-records` | `dataTypes`: `SLEEP` and/or `MENSTRUAL_CYCLE` | `HonorResult<HonorHealthData>` |
| `sport-records` | `dataTypes`: selected documented workout kinds | `HonorResult<HonorSportData>` |

Literal feed configurations preserve concrete `.fetchPage()` output hints; the engine stores the same JSON through its canonical generic record model. Optional `additionalScopes` declares extra required grants such as workout HR/location. Missing primary/additional scopes prevent polling. Native sensor categories without a public response schema stay `unknown`, as documented in [the read guide](HONOR.md). There is no new HONOR data format, normalization pass, per-sample ID, inferred deletion, or claimed complete sensor/model coverage.

The host chooses `historyStartMs`; a feed may override it for its own authorized first-link/history boundary. HONOR documents sample 180-day/workout 90-day horizons, statistics seven days including today, health records 30 days including today and initial health authorization today only. Calendar timezone and exact initial entitlement cannot be inferred from UTC durations. Choose a valid floor from the approved account/app context; an older rejected range remains an error rather than being silently skipped. Scope-table/REST web eligibility inconsistencies remain a production access gate.

Each fetch performs one request for an explicit window (default one day, configurable 1 ms–seven days), anchored strictly before the host clock. Responses remain native successful JSON envelopes in `CloudProviderRecord.data`; native HTTP headers are available on direct read tools but are not archived as a new payload wrapper. `id` is an opaque hash of configuration, account/owner/participant/subject, metric and query interval; `revision` hashes the body. These are **query-snapshot identifiers**, not native row identities. Success with empty arrays or permission-filtered fields remains that native snapshot, not proof of complete data or clinical absence.

The existing encrypted cursor binds the same owner/account/participant/subject/configuration/feed, window anchor, next boundary and page count. It supports continuation without exposing native credentials. `maxPagesPerCycle` defaults to 10000. Overlap (default one window) revisits prior intervals for late changes; full intervals align to the host's original grid to reuse snapshot IDs, while a changing partial tail creates another query snapshot. The store's canonical revisions capture corrections for matching queries; data across different windows is not deduplicated or treated as mutually replacing records. Hosts own snapshot retention/purge policy. No hidden vendor pagination, automatic size-bisection, silent clipping, checkpoint completion claim or delete inference is introduced. Size/shape failures block the job explicitly. Adjacent-boundary inclusivity and vendor daily aggregation mean arbitrary windows are not a guarantee of lossless per-record coverage; retain query boundaries and use the approved calendar rules.

The host must supply `rate` as an approved app/account safety budget. No public HONOR quota was established. `minimumSyncIntervalMs` defaults to fifteen minutes and is host policy; request spacing, concurrency, request/response-byte budgets, Retry-After and abort/timeout behavior come from the existing engine. Construction starts no HTTP, backend download or timer. `engine.start()` explicitly starts the shared scheduler; `runDue()` supports an external job runner without an internal timer.

## Disconnect, revocation and acceptance

`engine.disconnect()` stops local account work/removes its active grant; `purgeAccount()` additionally removes stored account/data/jobs/authorizations. Remote HONOR revocation is a separate privileged operation using `createHonorOAuth(...).revoke()` with an already host-authorized, bounded context. Local disconnect must still happen if remote revocation fails. Revoke does not accept a caller-supplied participant/token from a public route. Partial scope changes use explicit user reauthorization/reconnect and the existing generation guard; no undocumented remote per-scope revocation endpoint is invented.

Focused checks use synthetic credentials/data, real encrypted store workers, actual scheduler start/stop, callback replay/owner rejection, cached native verification, preserved source data, durable rotation before verification and 429 resume. Strict consumers verify native result hints. Portable module-worker, offline core-only install and selected bundle evidence prove modularity without native/HTTP/store/backend dependencies being forced. None establish live HONOR approval, an actual watch/phone, model sensor availability or hardware acceptance. [Native/model/store/export review](HONOR-FINAL.md) is now recorded; physical/accounts remain priority 1, last.

[Authorization](https://developer.honor.com/cn/docs/11001/reference/web-authorize), [code exchange](https://developer.honor.com/cn/docs/11001/reference/web-code2at), [refresh](https://developer.honor.com/cn/docs/11001/reference/web-rt2at), [verification](https://developer.honor.com/cn/docs/11001/reference/web-parse-at), [revocation](https://developer.honor.com/cn/docs/11001/reference/web-revoke), [errors](https://developer.honor.com/cn/docs/11001/guides/errorcode). Reviewed 2026-11-02; [source notes](../../src/integrations/honor/account-source.json).
