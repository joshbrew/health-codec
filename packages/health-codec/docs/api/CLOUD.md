# Read and sync a cloud account

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](API.md)

<details>
<summary>On this page</summary>

- [Try a sync without an account](#try-a-sync-without-an-account)
- [Connect a real account](#connect-a-real-account)
- [Runtime and composition](#runtime-and-composition)
- [Public operations](#public-operations)
- [Provider object contract](#provider-object-contract)
- [Raw data, timestamps, updates and logs](#raw-data-timestamps-updates-and-logs)
- [Polling, quotas, refresh and failure behavior](#polling-quotas-refresh-and-failure-behavior)
- [Bounds and storage lifecycle](#bounds-and-storage-lifecycle)
- [Implementing another store, including MongoDB](#implementing-another-store-including-mongodb)
- [Completion gate for every integration](#completion-gate-for-every-integration)
- [Validation and references](#validation-and-references)
- [Provider notes](#provider-notes)

</details>
<!-- end guide navigation -->

If you already have an authorized client and just need one reading, start with the [Oura sleep example](../../src/integrations/oura/README.md). For other providers, [find your account](../../src/integrations/README.md#health-records-and-fitness-services).

Use the cloud engine when your server needs to link accounts, refresh tokens or check for new records on a schedule.

## Try a sync without an account

From the repository root, use [Node.js](https://nodejs.org/en/download) 22.18 or newer.

~~~sh
node packages/health-codec/examples/cloud.mjs
~~~

The example links a simulated account, reads activity and device logs, then shuts down. Look for the records and a final line ending in `shutdown passed.` The database lives in memory and the example makes no network calls.

## Connect a real account

**Provider documentation** · [Oura](https://cloud.ouraring.com/v2/docs) · [Google Health](https://developers.google.com/health) · [Withings](https://developer.withings.com/api-reference/) · [Garmin](https://developer.garmin.com/gc-developer-program/personal/personal-api/)

| Step | What your server does |
| --- | --- |
| 1. Choose a provider | Check its supported readings, permissions and [minimum polling interval](#polling-quotas-refresh-and-failure-behavior). |
| 2. Link the account | Use `beginAuthorization` and `completeAuthorization` for browser sign-in, or `link` for a credential the provider accepts. |
| 3. Get records | Use `enqueue` and `runDue` for a single sync. Use `schedule` and `start` to repeat it. |
| 4. Read saved data | `read` returns stored records. Use `status` to check pending jobs and errors. |
| 5. Shut down | Stop new requests, wait for current work, then call `cloud.stop()` and `store.close()`. |

Keep credentials on the server. The signed-in person and the person whose records you fetch may be different. Your app must check access to that account.

[Operation reference](#public-operations) · [Storage options](#implementing-another-store-including-mongodb) · [Provider list](../../../../docs/cloud-integration-inventory.json) · [Huawei](../wearables/HUAWEI.md) · [Withings](../../src/integrations/withings/README.md) · [WHOOP](../../src/integrations/whoop/README.md)

## Runtime and composition

[Provider settings](#provider-object-contract) · [Polling](#polling-quotas-refresh-and-failure-behavior) · [Store and limits](#bounds-and-storage-lifecycle)

The engine is platform-independent ESM using Web Crypto, fetch, AbortController and
structuredClone. Run credential-bearing cloud operations in a trusted backend.
Browser compatibility of its primitives does not make client-side secret storage
appropriate. The task manager can call its own authenticated server routes, and can
compose those routes beside browser/local device APIs without bundling credentials.

An individual provider import loads its adapter and shared request helpers. Import
`health-codec/cloud` to add polling and account coordination. Import
`health-codec/cloud/node` to select the Node store. These routes share the public
`CloudError` class.

The Node store requires Node **22.18 or newer** with `node:sqlite`. SQLite is marked
experimental in the tested Node 22.18 runtime and emits its corresponding warning.
SQL, encryption and disk operations execute in one owned worker per store handle.
There is no per-account worker, timer, native addon or MongoDB dependency. Importing
the package or constructing an engine starts no polling or account reads. Opening
a Node store starts its storage worker only.

JSON describes data and the public API; SQLite is one persistence implementation.
The `CloudStore` contract is independent of SQL. MongoDB can implement the same
atomic operations without changing the provider API. No MongoDB adapter is shipped
yet. SQL versus documents is a host deployment choice, not a provider requirement.

```js
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';

const store = await createNodeCloudStore({
  path: absoluteDedicatedDatabasePath,
  encryptionKey: keyFromHostSecretManager, // exactly 32 bytes; stable across restarts
});
const cloud = createCloudEngine({
  providers: [providerAdapter],
  store,
  authorize: hostAccessPolicy,
  onEvent: (event) => hostDiagnosticSink(event),
});
// Host explicitly links accounts and schedules metrics before starting polling.
cloud.start();
// At host shutdown, first stop incoming routes/await their operations, then:
await cloud.stop();
await store.close();
```

`authorize` is required. The authenticated server determines `principalId`; do not
trust a request body's principal, owner or participant ID. The host implements
sharing/support roles and verifies who may link, read, schedule and disconnect a
target. A target is `{ id, providerId, ownerId, targetUserId, providerUserId?,
environment }`. Owner and target participant can differ only when the host permits
it. Organization keys require an explicit provider participant ID which the
adapter verifies. API keys alone do not imply access to arbitrary participants.

Scheduler `sync` authorization has `principalId: undefined`; the host policy must
explicitly permit the stored grant and current participant relationship. The engine
checks policy before fetching and before committing. Policy changes can therefore
deny a queued job. Historical records retain their stored routing/source; task
manager sharing or Drive ownership must be resolved by the host policy. This module
does not implement Google Drive sharing or silently upload local device streams.

## Public operations

All operations below return promises except `start` and `describeProvider`.

| Operation | Input and result |
| --- | --- |
| `link` | `{ principalId, target, credential, replaceGeneration? }` verifies the provider identity and granted scopes, then returns a `CloudAccount` |
| `beginAuthorization` | `{ principalId, target, replaceGeneration? }` returns `{ authorizationUrl }` with one-use state and S256 PKCE by default |
| `completeAuthorization` | `{ principalId, providerId, state, code }` consumes the bound flow, exchanges the code and verifies identity before linking |
| `enqueue` | `{ principalId, accountId, metric }` requests one incremental sync cycle, subject to minimum intervals/backoff |
| `schedule` | `{ principalId, accountId, metric, everyMs }` enables recurring cycles; `everyMs: null` removes the queued/recurring job, retaining records and checkpoint |
| `runDue` | Optional `{ maxJobs }` performs a bounded pass; returns `{ accountId, metric, code }[]` in completion order |
| `start` | Starts one scheduler timer for all accounts; repeated calls are harmless |
| `read` | `{ principalId, accountId, metric, after?: 0, limit?: 100 }` returns `{ records, after }` |
| `status` | `{ principalId, accountId }` returns sanitized `{ account, jobs }`, including due time, attempts and last code |
| `ingestWebhook` | `(providerId, { headers, body: Uint8Array })` verifies exact bytes before deduplication/routing; returns `{ duplicate, queued }` |
| `disconnect` | `{ principalId, accountId }` revokes local use, removes credentials/jobs and invalidates outstanding lease commits |
| `describeProvider` | `(providerId)` returns declared metric/scopes/intervals, authentication, refresh, webhook and quota capabilities |
| `stop` | Permanently closes this engine, aborts provider operations, clears its timer and waits for active `runDue` work |

There is no implicit global read, cross-account merge or participant enumeration.
`describeProvider` reports configuration, not proof of real endpoint compatibility.
An engine cannot be restarted after `stop`; construct another over the same store.
`stop` is not an application-wide request barrier: the host must drain its link,
OAuth and webhook route promises before closing storage. A storage transaction
already accepted before cancellation can finish; uncommitted late provider replies
are ignored and generation/lease checks fence stale work.

OAuth transactions expire after ten minutes and bind principal, provider, target,
client, redirect URI, scopes, verifier and optional previous generation. The verifier
is not returned in the authorization URL. Explicit provider-documented PKCE absence
requires `pkce: { unsupportedReason: '...' }`; there is no fallback retry without it.
Callback validation and HTTP routing remain the host's job. An active account cannot
be overwritten. Reauthorization/reconnect uses its inactive account's exact
`generation` as `replaceGeneration`, either in `link` or `beginAuthorization`.
Reconnection must preserve owner, participant, provider identity and environment;
it generates a new generation and resets jobs/checkpoints. Existing history remains.
Start the desired schedules again after reconnect.

## Provider object contract

Import `CloudProvider`, `CloudContext`, `CloudPage` and related types from
`health-codec/cloud`. Adapters are trusted server modules, not sandboxed plugins.
They must use `context.request` for **all** provider HTTP operations, honor its
signal, and not create their own background timers. Unrelated global fetch calls
inside an adapter cannot be intercepted or quota-accounted by this engine.

Required declarations are `id`, `environment`, exact `origins`, `authKinds`, `metrics`,
`rate`, `verify` and `fetchPage`. Optional declarations are `maxConcurrency`, `oauth`,
`exchangeCode`, `refresh`, `verifyWebhook` and test-only `allowHttpLoopback`.

Each metric is `{ scopes: string[], anyScopes?: string[], minIntervalMs }`.
All `scopes` are required; nonempty `anyScopes` additionally requires at least one
alternative, before reads, after refresh and for webhook jobs/records. Use branches
when endpoints have different grants, detail, history, quotas or deletion behavior.
Do not collapse raw samples, daily summaries, session records and device/event logs
into one generic wellness score. One metric may use a versioned cursor object to
coordinate multiple documented endpoint pages when the provider requires it.

| Function | Responsibility |
| --- | --- |
| `verify(context)` | Return `{ providerUserId, scopes }` verified from the upstream service; check organization member authorization rather than echoing a caller-supplied ID |
| `fetchPage({ ...context, metric, cursor })` | Read one bounded page; return `{ records, cursor, hasMore }`; preserve the exact provider data and explicit pagination/backfill semantics |
| `refresh(context)` | Return the full new credential with verified token-response scopes and expiry; an omitted refresh token retains the old token, while a supplied rotated token replaces it |
| `exchangeCode({ target, signal, nowMs, request, code, verifier?, redirectUri, requestedScopes })` | Exchange through the bounded route; requested scopes come from the stored transaction and are only a ceiling, never proof of consent |
| `verifyWebhook({ headers, body, nowMs, signal })` | Verify authenticity/freshness; return `{ id, providerUserId, metrics, records?, objects? }`; reject before trusting event contents |

Credentials are `{ kind, accessToken, refreshToken?, expiresAtMs?, scopes, providerData? }`; kind is
`oauth2`, `api-key`, `organization-key` or `personal-token`. There is no assumption
that an OAuth refresh response returns `scope`: the adapter must apply that API's
documented missing-scope behavior and return an explicit resulting scope array.
Provider identity cannot change on refresh. Credential scope expansion is rejected.
Scope reduction is persisted and prevents future reads of affected metrics.
`providerData` is validated JSON limited to 16 KiB and encrypted with the credential,
never included in public account/status. It can hold issuer-binding/CSRF metadata.
OAuth configuration supports space/comma `scopeSeparator` and bounded
`authorizationParameters` (such as demo mode); reserved security parameters cannot
be replaced through that map.

`context.request({ url, method?: 'GET', headers?, body? })` returns `{ data, headers }`.
The engine enforces exact origin allowlists, HTTPS, no redirects, no ambient cookies,
bounded UTF-8 JSON responses, and an atomic quota reservation before every request.
GET/POST/PUT/PATCH/DELETE are available for documented reads, token exchange and explicit
subscription administration; successful empty HTTP 204 returns JSON null. An endpoint
with a documented empty acknowledgement (including HTTP 200) can explicitly request
`allowEmptyResponse: true`. A documented plain-text response can opt into
`responseFormat: 'text'` (for example, Garmin Personal's token POST). This retains
the same UTF-8, byte, deadline, allowed-origin, redirect, quota and error limits;
the response `data` is a string. The default remains strict JSON. Other
empty/malformed JSON responses fail closed. The engine does not implement
device/therapy controls. HTTP only works with explicit testing opt-in and literal
`127.0.0.1`/`::1` origins. Cookies, host and proxy/connection headers are rejected.
Fixed-scope providers can set `oauth.omitScopeParameter: true` to omit the scope
query parameter while retaining the internal transaction/grant ceiling. Other
providers continue sending their configured scope parameter.
Only content type, Retry-After and rate-limit headers are returned. HTTP error bodies
are discarded. Binary downloads, streaming HTTP, attachment URLs, XML and CSV need
separate bounded APIs; do not claim support for them from this JSON route.
`request.numericMode: 'lossless-integers'` preserves integer tokens outside Number's
safe range as decimal strings before parsing; fractions/exponents keep normal
Number semantics. `parseCloudJson(text, mode)` exposes the lexical/parser primitive
for explicitly bounded provider string payloads. It returns `unknown`; the engine
additionally validates finite JSON, node/depth/byte bounds. Adapters may call
`context.deferRequestsUntil(epochMs)` to persist an app-wide gate for documented
quotas reported inside a successful HTTP response body.
`rate.resetAfterHeader` may explicitly name a provider-documented relative-seconds
rate-limit header. On HTTP 429 its bounded integer delay is combined with
Retry-After using the later value. There is no global guess about whether a reset
header means epoch time or relative seconds; WHOOP declares its documented format.
Polar explicitly selects `resetAfterHeaderFormat: 'polar-pairs'`: its two relative
reset values are matched to the documented short/day usage and limit pairs, waiting
for the exhausted windows. Successful paired exhaustion can defer the same app gate.
See [Polar AccessLink](../wearables/POLAR-ACCESSLINK.md) for the full account/data/event contract;
its binary/XML downloads use a separate explicitly bounded host byte hook.

## Raw data, timestamps, updates and logs

A page record is `{ id, revision?, deleted?, observedTimeMs?, data? }`. `data` is
provider-preserving finite JSON: retain original units, timestamps/timezone, sampling
metadata, status/quality flags, annotations, firmware fields and upstream IDs.
The adapter documents any schema conversion. A derived HRV/recovery score is not raw
PPG, ECG or RR data. Lack of access to a raw stream is an explicit coverage limit.

JSON has no bigint, binary, NaN, infinity or undefined values. Preserve large source
integer IDs/timestamps as original strings instead of rounding them through Number;
an adapter needing such values must use a lossless upstream representation/parser
before numeric precision is lost. Plain finite provider JSON is validated, copied
and bounded; accessor-bearing objects and sparse arrays are rejected. The current
HTTP JSON parser defaults to standard JSON.parse. Opt in to lossless-integer mode
for large IDs; arbitrary-precision decimal/exponent parsing is not provided.

The store adds `metric`, `receivedTimeMs`, and `source` containing transport `cloud`,
provider/account/participant/owner IDs, provider user ID, environment and account
generation. These routing fields come from the persisted account, not raw payloads.
`observedTimeMs` is optional; retain original calendar/timezone values in `data`
rather than guessing UTC for a local date. Receipt time is a different clock.

Storage retains the **latest** record per `(accountId, metric, upstream id)`. Updates
replace it and advance a monotonic change sequence; deletions are retained tombstones.
Missing records in a provider response do not imply deletion. `read.after` is the
opaque forward change sequence; save returned `after` only after processing the
whole page. A record updated several times before a read exposes its latest state,
not every revision. Reads are not a snapshot across pages or an immutable audit log.
If all revisions are required, the host must archive authorized outputs separately.
Repeat upstream deliveries are idempotent by ID but still advance the sequence.

`hasMore: true` requires a changed cursor. Page data and cursor commit atomically,
so an invalid/oversize page advances neither. The cursor is retained after a completed
cycle and passed to future syncs; the adapter must design it to discover later
updates, backfills and deletes, not store an exhausted page token forever. Final-page
completion schedules the next cycle; pagination pages can continue immediately.
Direct, native-store, Strava and aggregator copies retain their own provenance;
deduplication across services is an explicit host policy.

Provider data logs (device events, diary entries, sessions, annotations or access
history exposed by that API) belong in documented metric branches with source data.
`VerifiedCloudEvent.records` may contain up to 100 `{ metric, record }` entries,
64 KiB combined, for notification-only events with no history endpoint. Empty
follow-up `metrics` is allowed when records exist. Duplicate metric/record IDs are
rejected. The engine checks current host `sync` policy for each account/metric,
and storage rechecks generation/scopes before atomically deduplicating, storing logs
and enqueuing follow-up reads. A transaction failure commits none of those steps.

`VerifiedCloudEvent.objects` optionally supplies up to 100 `{ metric, notification:
{ objectId, eventTimeMs, deleted } }` entries, sharing the 64 KiB combined records/
objects bound. Empty `metrics` is allowed when objects or records exist. Objects
are authenticated and host-authorized independently like logs. The worker coalesces
each account/metric/object, retains a processed event-time/delete watermark and
claims one pending object with the account lease. `context.notification` and the
claimed job carry it to `fetchPage`; targeted output must contain exactly one
matching record/tombstone, unchanged history cursor and `hasMore: false`.
Commit atomically acknowledges only that exact notification version. A newer
notification fences the older result, and a pending change/delete fences history
responses already in flight. Older events cannot undo later watermarks; equal-time
deletion wins. Targeted jobs leave backfill checkpoints independent and recover
after restart. A separate queued history request or recurrence remains scheduled.
Pending payloads are bounded by `maxJobs`, retained watermark identities by
`maxRecords`, with encrypted payloads and plaintext routing/time/delete metadata.
There is no automatic watermark eviction. Disconnect/reconnect clears object work.
When an adapter confirms that a delete notification is stale and returns a current
record instead, the processed deletion flag follows that result, allowing history
reconciliation. Exact-object backlog drains under quotas/leases like pagination;
it does not reset a history checkpoint or start an automatic polling timer.

Engine diagnostics are separate: `onEvent` emits only `type`, `accountId`,
`providerId`, job `metric`, `code` and optional bounded numeric `upstreamStatus` (HTTP or provider
body status). Event types currently include `linked`, `synced`, `sync-failed`,
`disconnected`, `store-error` and `scheduler-error`. Observer exceptions are ignored.
No provider response bodies, URLs, headers, tokens or exception messages are emitted.
IDs can still be sensitive; the host controls their diagnostic retention/access.
`status.jobs` is current job state, not a historical request log. There is no built-in
request tracing, persistent diagnostic archive or sensor waveform recording.

## Polling, quotas, refresh and failure behavior

One active account lease serializes all its metrics and OAuth refreshes across
engines sharing the same store. Global and provider concurrency limits also apply
across that store. Use one provider ID per app credential/rate-limit pool, including
consistent environment and quota configuration on every instance. Different app
credential pools require distinct provider IDs/stores. Different databases cannot
coordinate an upstream app quota automatically.

The scheduler has one timer with a 250 ms minimum rescan and 30 second idle maximum;
this is queue checking, not 250 ms provider polling. Set provider-specific metric
minimums and recurring intervals according to latency and permitted use. Manual and
webhook triggers cannot bypass those minimums. Webhooks during a running fetch leave
a dirty version so another cycle is retained. Setting `everyMs: null` cancels queued
work; a currently running request can finish, but removed-job commits are rejected.

App/account quotas are declared fixed windows and optional minimum spacing. Choose
conservative windows for APIs with sliding/token-bucket policies. HTTP 429, and 503
with Retry-After, persist an app-wide gate; Retry-After accepts seconds or HTTP date.
A 429 without a usable header defaults to 60 seconds. Other quota response headers
are available to the adapter but are not automatically interpreted. Custom provider
throttle errors can specify `new CloudError('rate-limited', retryAtMs)`; this sets
that job's due time, not a global provider gate. No hidden provider quota is inferred.
Short delays within a declared minimum spacing are awaited with cancellation, at
most two seconds total per request. Longer delays become durable retries. This
allows bounded nonce/list/detail operations to finish without bypassing app quotas.

Transient failures back off exponentially from one second to one hour, with up to
25% jitter, and block after eight failures. Rate-limited attempts do not consume
that retry count. Invalid protocol/input, forbidden access, generic provider errors
and capacity errors block the job immediately. `enqueue` can retry an active
account's blocked job after correction; it does not bypass persisted backoff.
Account `reauthorization-required` needs a verified reconnect. Error codes are
`invalid-input`, `forbidden`, `unauthorized`, `reauthorization-required`,
`rate-limited`, `transient`, `provider-error`, `protocol`, `capacity`, `deadline`,
`closed`, `stale` and `store`. Exception messages are sanitized code strings.

Tokens refresh 30 seconds before declared expiry, or once after an HTTP 401.
Refresh intent is durable before the exchange. New credentials are persisted before
verification/fetch; throttled verification resumes with the new credentials rather
than refreshing twice. A lost response/crash during rotation is ambiguous and
requires reconnect instead of retrying a possibly consumed old token. A definitive
rate-limit rejection clears refresh intent and retries later. Providers must throw
`rate-limited` only for definitive rejection, not an uncertain transport failure.
Leases expire after the job deadline plus one second; expired owners cannot commit.
Restart resumes durable queued jobs after lease expiry. Call `start` explicitly on
the new host, or drive bounded `runDue` calls through the host's scheduler.

## Bounds and storage lifecycle

| Engine setting | Default | Allowed |
| --- | --- | --- |
| `maxConcurrency` | 4 | 1–32 |
| Provider `maxConcurrency` | 2 | 1–32 |
| `jobTimeoutMs` | 30,000 | 10–300,000 ms |
| `maxRequestsPerJob` | 8 | 1–64; includes refresh/verify requests |
| `maxRecordsPerPage` | 1,000 | 1–10,000 |
| `maxResponseBytes` | 1 MiB | 1 KiB–4 MiB; also validated page JSON budget |
| `runDue.maxJobs` | 32 | 1–256 per pass |

Additional fixed limits: 128 providers, 128 metrics/provider, 16 origins/provider,
32 outbound headers, 64 KiB request body, 16 KiB cursor, JSON depth 32/65,536 nodes,
16 KiB credential tokens, 128 scopes, webhook body 64 KiB/64 headers. A read returns
at most 1,000 records and approximately 4 MiB encrypted record payload, with a forward
cursor for the remainder. The limits are guardrails, not throughput guarantees.

| Node store setting | Default | Allowed |
| --- | --- | --- |
| `maxAccounts` | 1,000 | 1–100,000 |
| `maxJobs` | 10,000 | 1–100,000 |
| `maxRecords` | 100,000 | 1–10,000,000 |
| `maxRecordBytes` | 256 MiB | 1 KiB–1 TiB ciphertext payload |
| `maxEvents` | 10,000 | 1–1,000,000 |
| `maxOAuthTransactions` | 128 | 1–10,000 |
| `maxPendingRequests` | 64 | 1–256 |
| `operationTimeoutMs` | 5,000 | 100–60,000 ms |

The path is an absolute dedicated database file with an existing parent directory,
or `:memory:`. Unrelated databases/schema versions and the wrong encryption key are
rejected. Multiple local handles can share a database; SQLite uses WAL, FULL
synchronous mode and immediate write transactions. This is a local file adapter,
not a claim of distributed/network-filesystem SQLite support. A stalled storage
worker is terminated and its pending operations reject; recreate the handle after
addressing the cause. `close` is idempotent and terminates its worker.

Credentials, OAuth payloads, cursors, object notifications and raw records use AES-256-GCM with random
nonces and row-specific associated data, including in WAL. The host supplies and
retains the encryption key; the store never persists it. This is **field encryption**:
account IDs, participants, provider IDs, scopes/status, record IDs/sequences, quota
counts, event IDs and timings are query metadata and remain plaintext. Record-byte
limits cover record ciphertext, not total database/WAL/backups or process memory.
Capacity errors roll back a page; records are never silently evicted. Webhook IDs
expire after 24 hours and are pruned on ingestion; expired OAuth entries on new
authorization. Retained account/history rows are bounded but not automatically pruned.

Disconnect removes live credentials/jobs and preserves authorized history. It does
not call the vendor's remote revocation endpoint, securely erase old WAL/backups,
rotate encryption keys, purge history, or implement a retention/export policy.
Those require explicit host/provider implementation. Keep database/key backups
consistent; restoring an old backup after refresh-token rotation can require
reauthorization. The SQLite worker transactionally upgrades its own version-1
schema to version 2 (object notifications and job history flags); unrelated/future
schemas are rejected. There is no general migration or key-rotation tool.

## Implementing another store, including MongoDB

The exact typed protocol is `CloudStoreOperations` in the shipped
`dist/cloud/types.d.ts` (source: `src/cloud/types.ts`).
Implement `invoke(operation, input)` as a host-only API; do not expose it as an
unauthenticated RPC or hand its credential operations to a browser.

| Operations | Required atomic behavior |
| --- | --- |
| `createAccount` | Reject active overwrites; compare inactive generation/routing on reconnect; replace grant and clear its old jobs/checkpoints atomically |
| `getAccount`, `getCredential` | Return account state/current-generation active credential; never leak credentials in public account metadata |
| `putOAuth`, `takeOAuth` | Capacity/expiry enforcement; one-use compare-and-consume bound to provider and principal |
| `enqueue` | Unique account/metric job; monotonic version, minimum interval, persisted retry delay, recurrence update/cancellation |
| `webhookAccounts` | Return at most 1,000 active accounts for a verified provider subject, failing on overflow; no credentials |
| `webhook` | Atomically deduplicate, persist optional notification-only records and enqueue follow-up jobs for host-authorized account/generation/metric tuples; recheck scopes/generation and preserve active-fetch dirty versions |
| `claim` | Due/pending/active selection and exclusive account lease; global/provider concurrency admission atomic across all instances; no busy-provider starvation |
| `reserve`, `deferProvider` | Atomic app/account quota reservation, time/spacing gates and durable Retry-After; denied reservation consumes nothing |
| `markRefreshing`, `replaceCredential`, `confirmCredential`, `cancelRefresh` | Current generation, active status, lease owner and unexpired lease required; durable intent/rotation/verification state transitions |
| `commitPage` | Same guards plus extant compatible job version; upsert all records, byte/row accounting, cursor, dirty/recurring schedule and lease release in one transaction |
| `failJob` | Guard lease/generation, preserve retry count semantics, update due/code/account status and release lease atomically |
| `disconnect` | Compare generation, revoke credential, cancel jobs and invalidate lease atomically |
| `read` | Ordered latest-record change sequence with bounded continuation; persisted account routing supplies provenance |
| `nextDue`, `status`, `stats` | Correct gate/lease-aware wake time, sanitized state and bounded diagnostics |

Useful unique keys are account ID, `(account, metric)` jobs/checkpoints,
`(account, metric, upstream record ID)`, `(provider, event ID)`, and OAuth state.
Index due jobs/status/provider, account lease expiry, record sequence and expiry.
A MongoDB implementation needs compare-and-swap predicates for generation/lease
and atomic multi-document coordination where an operation spans collections. TTL
cleanup alone cannot enforce OAuth/event expiry at read time. A process-local mutex
cannot satisfy cross-instance quota or lease guarantees. Scope encryption to the
same payloads and preserve row/byte/queue bounds, rollback and restart behavior.

MongoDB documents [single-document atomicity and conditional updates](https://www.mongodb.com/docs/manual/core/write-operations-atomicity/)
and [transactions across documents](https://www.mongodb.com/docs/manual/core/transactions/).
Its required deployment/transaction/write-concern choices belong in that adapter's
own guide and conformance tests. The SQLite fixture suite is a reference for
behavior, not proof that an unimplemented MongoDB store satisfies the contract.

## Completion gate for every integration

Before advancing to another provider, audit its **whole documented read surface**,
not just a convenient metric. Use the repository's
[completion template](../../evidence/reports/cloud-provider-completion-template.json).

1. Inventory every relevant sensor stream, raw download, intraday/history series,
   summary, session/workout, diary, annotation and device/event log. Record exact
   official source/version/date, endpoint, supported models/regions and route.
2. For each surface record fields, native units/clocks/timezones, quality/status,
   source identity, history depth/resolution, permissions/scopes and access tier.
   Separate raw signals from vendor-derived scores. Confirm binary/export limits.
3. Document all pagination, incremental cursor, edits/deletions, backfill limits,
   webhook authenticity/subscription/challenge/replay, polling cadence and quotas.
4. Implement each feasible permitted surface, or give a concrete explicit reason
   it is unavailable, gated, deprecated or separately deferred. An unimplemented
   available endpoint remains incomplete; a brand logo is not a coverage claim.
5. Provide working setup/call/read examples, full record/log access, runtime/threading
   requirements, ownership/reconnect/shutdown behavior, and fixture/live test status.
   Test exact fields, empty/partial pages, late edits/deletes, permission loss, quota
   failures, cancellation, restart and concurrency where applicable.
6. Record what requires the user's credentials, approval, SDK or physical hardware.
   Never label a synthetic fixture as live validation. Keep actual sensor/store
   limitations in the guide and progress inventory before marking the increment done.

The same standard applies to local/native implementations: supported modes/channels,
raw/status/log fields, settings, clocks/units, dropped samples, framing, transport and
platform/firmware restrictions must be documented before claiming complete coverage.
Existing guides remain the source of truth for their implemented subset and stated
validation gaps; this foundation does not expand their hardware support.

## Validation and references

`engine.enqueueObject({principalId, accountId, metric, objectId})` explicitly
reconciles one resource through a provider whose metric opts into
`objectReconciliation`. It uses current `enqueue` host policy, scope/account checks,
the atomic store `enqueueObject` operation, existing object capacity/quotas and
version fencing. It accepts no callback body, event timestamp or deletion claim.
Only an authenticated provider read determines returned data/deletion; history
cursors remain unchanged. Concept2 result/detail/stroke branches implement this
contract. Other providers remain unopted-in unless they explicitly implement it;
custom stores must implement the new atomic operation. Unauthenticated callbacks
still require host binding/rate control and never become verified data by parsing.

`engine.purgeAccount({principalId, accountId})` is an explicit local erasure action,
separate from stopping access with `disconnect` or remotely revoking a provider.
It requires the host's `purge` authorization action and the store's atomic
`purgeAccount` operation. The SQLite worker removes that account's live records,
credentials/account row, jobs/cursors/notifications and pending OAuth flows, and
updates capacity counters. Shared app quota/dedupe state remains. Hosts must deny
new link attempts after withdrawal and handle backups, WAL/free-page remnants,
browser/downloaded/derived copies and any required upstream revocation themselves.
Live-row deletion does not certify complete physical erasure. See [Wahoo](../health-services/WAHOO.md)
for the tested lifecycle and provider-specific access restrictions.

The cloud tests run real Node SQLite workers, two simultaneous handles, actual
disk/WAL restart/tamper checks, and an actual loopback HTTP server. Provider account
data and OAuth responses are synthetic. No health account credentials or external
provider traffic were used. The full package also retains its prior acquisition,
processing and worker checks. No real provider API is validated by this increment.

Primary protocol references: [OAuth security BCP, RFC 9700](https://www.rfc-editor.org/rfc/rfc9700.html),
[PKCE and its test vector, RFC 7636](https://www.rfc-editor.org/rfc/rfc7636.html),
[HTTP Retry-After, RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html),
[tested Node 22.18 SQLite API](https://nodejs.org/download/release/v22.18.0/docs/api/sqlite.html).
These references inform the implementation; no code or runtime dependency from the
earlier Fitbit/device-decoder packages is imported.

## Provider notes

[Intervals.icu](#intervalsicu) · [Ride with GPS](#ride-with-gps) · [Nightscout](#user-owned-nightscout) · [Google Health and Fitbit](#google-health--fitbit-migration) · [Suunto](#suunto-cloud) · [TrainingPeaks](#trainingpeaks) · [Biostrap](#biostrap--sensor-bio) · [Dexcom](#dexcom) · [Cronometer](#cronometer-explicit-file-ingestion) · [MyFitnessPal](#myfitnesspal) · [Empatica](#empatica-approved-study-objects)

These notes describe provider-specific limits. Use the linked guides for setup and example requests.

### Intervals.icu

The separate [Intervals.icu adapter](../health-services/INTERVALS.md) supplies 70 fixed read routes,
14 default acquisition branches and optional recorded activity streams. It uses
personal Basic API keys or per-user OAuth/S256, preserving raw channels, anomalies,
calendar clocks and vendor source fields. Known API-key/invitation fields are
removed before health records are returned. There are no coaching-directory,
sharing or messaging capabilities in this adapter.

Bounded date windows, overlap/full scans and exact authorized rechecks work with
the existing coordinator, SQLite worker and object queue. Explicit file transports
own their byte limits and quotas. Callback body secrets produce hints only, and
upstream access restrictions remain in effect. The guide and machine-readable
audit document all 149 reference operations/111 schemas and live-validation gaps.
This increment ran 37 focused checks, strict build/public consumers and an offline
15-branch example; the prior 553-test full suite was not rerun.

### Ride with GPS

The independent [Ride with GPS adapter](../health-services/RIDEWITHGPS.md) adds 24 read operations,
recorded trip sensors, route geometry/cues, collections/pins/events, task
diagnostics and eight explicit GPS export combinations. Six default polling
branches use Basic personal/organization tokens or per-user OAuth; two additional
organization branches require explicit opt-in and actual upstream entitlements.

Server-watermark sync, paginated baselines and durable pending IDs avoid
re-fetching unchanged tracks. Pin membership and foreign authors stay distinct
from owned physiological records. Signed callbacks are authenticated hints with
no documented freshness, so they cannot inject data or deletions. The guide
documents long-track/unpaginated-backlog limits, all 61 schema operations/41
schemas, and live validation gaps. This increment ran 29 focused checks, strict
build/public consumers and an offline example; the full suite was not rerun.

### User-owned Nightscout

[Nightscout](../home-health/NIGHTSCOUT.md) adds five raw v3 collection branches with bounded baseline/history polling, same-millisecond tie handling and authenticated exact-object deletion checks. Installation identity stays separate from the host-authorized patient/participant.

Subject-token to JWT exchange is Nightscout-specific, not OAuth; host logging must redact the credential-bearing exchange path. Ten explicit v1 reads, two derived v2 helpers and bounded CSV/XML downloads remain opt-in.

The separate `health-codec/cloud/nightscout-storage` import accepts an optional Socket.IO client factory, has no bundled transport dependency and emits bounded source-bound hints or transient previews.

Every subscription/reconnect requires REST catch-up; socket deletes never directly remove stored data.

All 29 declared v1/v3 operations and 52 schemas are inventoried with exclusions. 34 focused checks and actual Socket.IO 4.8.3 loopback passed; production Nightscout/CGM/credentials remain unvalidated.

### Google Health / Fitbit migration

[Google Health](../health-services/GOOGLE-HEALTH.md) implements the v4 own-account data surface. It includes 39 stable readable types, explicit beta temperature, raw source/quality/clocks, ECG waveforms, HRV/sleep/nutrition, rollups, devices and TCX.

Confidential OAuth/S256, granular grants, identity verification and sealed on-demand refresh use the existing coordinator.

Unnamed samples are retained in complete window pages/manifests, not assigned fabricated sample IDs; use `assembleGoogleHealthWindows` rather than summing every stored page.

Separate imports provide eight explicit project-admin calls and built-in Web Crypto verification for the documented Tink/ECDSA webhook protocol.

Verified callbacks are hints; arbitrary historic interval re-query/durable queue integration belongs to the host and is not claimed by a generic recent-history enqueue.

All 27 v4 methods/151 schemas/601 fields and 44 guide types plus beta differences are audited, including scope discrepancies and SMART Health Links exclusions. 32 focused checks and the offline real-SQLite example pass; actual public Google signing keys imported, authenticated user/OAuth/data/webhook delivery remain unvalidated.

### Suunto Cloud

[Suunto](../wearables/SUUNTO.md) adds 20 read operations, 37 workout extension selectors, five default/eight optional-selection polling branches and explicit FIT/GPX/ZIP exports.

Current workouts use modification anchors and durable exact-key reads; 24/7 samples use bounded adaptive parts/completion manifests, retaining duplicates/null/source groups and a fixed history floor. Use `assembleSuuntoSampleWindows` to select active parts.

Confidential Basic OAuth/state uses the documented coarse workout grant and sealed token-response identity; no undocumented PKCE enforcement or profile endpoint is claimed. Default public Developer quota is 10/minute and 200/week; no Production quota is guessed.

Separate HMAC verification supplies authenticated hints for five current event types and signed earlier forms; host authorization/durable range re-query remains required.

All 32 public operations/110 schema entries audited, including older FAQ conflicts and two detail-service HTTP400 resources.34 focused checks and the offline actual-SQLite example pass; real partner app/keys/tokens, data/extensions/files/callback/device validation pending.

### TrainingPeaks

[TrainingPeaks](../health-services/TRAININGPEAKS.md) adds 35 JSON reads, two explicit existing-upload status reads, five structured-workout formats and 14 selectable polling branches.

Sensor channel order, relative clocks, raw units, strength prescriptions, wellness/nutrition logs and exact int64 workout IDs are preserved. Athlete and coach grants are separate; coach selection requires a fresh roster proof plus host permission.

Default six-hour polling uses bounded change feeds/exact reads or calendar-window manifests, with no guessed upstream quota.

Public partner documentation requires approval and excludes personal-use API access. All 51 active indexed operations and 83 wiki pages are audited, including path/scope/shape conflicts.

Subscription management is explicit; public docs do not specify sufficient delivery authentication/replay details for a built-in callback verifier. 36 focused checks, public declarations and the offline real-SQLite example pass; live scopes/Premium behavior/route conflicts/files/OAuth/partner delivery remain unvalidated.

No health writes or original completed-file download is assumed.

### Biostrap / Sensor Bio

[Biostrap / Sensor Bio](../wearables/BIOSTRAP.md) uses current sensorbio.com API/auth hosts, selected-member organization keys or documented coarse individual OAuth, and 14 current polling branches.

All 33 current operations/97 schemas/344 property entries and the historical 25 paths/90 schemas are audited. The optional Node transport uses built-in HTTP/2 with pooled verified-TLS sessions and bounded queues/bytes/deadlines; Node default fetch must not be assumed to negotiate HTTP/2.

Both public hosts negotiated h2 in credential-free handshakes, with zero account HTTP requests.

21 JSON reads include two retired timeseries routes gated behind explicit direct-client opt-in. No automatic retired-stream polling or newer-device raw-export claim: the documented async PPG/accel/gyro export is deprecated and EVO-only. Export/email requests and single-use native SDK token minting are explicit host-authorized helpers; none ran against the live service. 44 focused checks (35 API/real encrypted SQLite plus nine real TLS HTTP/2) and the offline example pass. Native SDK/radio, live credentials/scopes/entitlements, OAuth-documentation conflicts and physical data remain unvalidated.

### Dexcom

[Dexcom v3](../home-health/DEXCOM.md) adds six region-bound read branches, confidential rotating OAuth and upload-watermark dataRange discovery for late history. Every envelope proves the client-scoped subject.

Nominal device clocks, glucose status/units, source event logs and nested schedules remain raw; no synthetic observed UTC timestamp is assigned. Default hourly cycles use bounded complete-day manifests, adaptive dense-response parts and periodic full reconciliation.

The optional `health-codec/cloud/dexcom-node` transport enforces verified TLS1.3 using built-in Node HTTPS with pooled sockets and explicit concurrency/queue/byte/deadline bounds. Server secrets stay on the host.

No unpublished Share/Follow login, write, webhook, arbitrary-user, export or remote revoke endpoint is inferred. Sandbox/approved production credentials and actual CGM data remain untested. Eight operations/21 schemas/128 property entries are audited; 40 focused API/SQLite/TLS checks pass.

### Cronometer: explicit file ingestion

[Cronometer](../health-services/CRONOMETER.md) now has independent user-export readers under `health-codec/files/cronometer`, not a fictitious cloud provider.

The current official partnership route evaluates API access for selected organizations; no public routes/auth/scopes/quotas/polling contract was established.

Local CSV/recipe JSON, owner-bound staged imports, incremental backpressure and optional browser/Node workers are implemented and pass 32 focused checks. Eight CSV categories mean schema-neutral structural coverage, not verified current vendor export layouts.

Native nutrition, reports/attachments and actual partner schemas remain incomplete. No login scraping, automatic export/download or Drive sharing occurs.

### MyFitnessPal

[MyFitnessPal](../health-services/MYFITNESSPAL.md) adds nine typed approved-partner reads/five polling branches, 13published expected models/80 fields, and explicit revoke/subscription controls. Current portal access is closed to new clients.

Fixed client/user grants, complex-field inclusion, calendar manifests and validated Link pagination preserve native data. Callback hints remain unverified; no automatic callback mutation.

Three explicit user-export CSV/worker categories reuse a shared parser with provider-specific ownership/errors. 27 new tests and 32 changed shared-CSV regressions pass; live existing-partner/current export validation pending.

### Empatica approved study objects

`health-codec/cloud/empatica` is a read-only owner/user/prefix-bound object driver with exact conditional ranges and explicit checkpoint polling. Host credentials remain in the host AWS SDK/private transport; it does not implement undocumented vendor REST login or study administration.

[Empatica guide](../biofeedback/EMPATICA.md) covers raw Avro, 30 biomarker formats, reports, typed common file handles, workers and access gates.
