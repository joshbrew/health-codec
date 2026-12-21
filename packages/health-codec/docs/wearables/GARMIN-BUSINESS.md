# Garmin Business: account linking and controls

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)

<details>
<summary>On this page</summary>

- [Setup](#setup)
- [Public wire contract](#public-wire-contract)
- [Expiry and durable rotation](#expiry-and-durable-rotation)
- [Permissions and records](#permissions-and-records)
- [Explicit upstream disconnect](#explicit-upstream-disconnect)
- [Coverage gates and remaining work](#coverage-gates-and-remaining-work)
- [Validation](#validation)

</details>
<!-- end guide navigation -->

Independent module: `health-codec/cloud/garmin/business`. This increment implements
the public OAuth/account-control contract, not Garmin Business sensor ingestion.
There are two stored metrics: `account` and `permissions`. Full health/activity
history, push/ping callbacks, raw exports, training/courses and Golf still require
the approved product reference and entitlement details.

The implementation follows Garmin's public
[OAuth2 PKCE specification](https://developerportal.garmin.com/sites/default/files/OAuth2PKCE.pdf).
Its six logical operations are audited in
[garmin-business-coverage.json](../../evidence/coverage/garmin-business-coverage.json). No Personal test
key is used, stored or included. Business needs its own approved application
client ID/secret, redirect registration and consenting end users.

## Setup

```js
import { createCloudEngine } from 'health-codec/cloud';
import { createNodeCloudStore } from 'health-codec/cloud/node';
import { createGarminBusinessAccountProvider } from 'health-codec/cloud/garmin/business';

const store = await createNodeCloudStore({
  path: './private-health.sqlite',
  encryptionKey: await applicationSecrets.getHealthStoreKey(),
});
const provider = createGarminBusinessAccountProvider({
  clientId: await applicationSecrets.getGarminBusinessClientId(),
  clientSecret: await applicationSecrets.getGarminBusinessClientSecret(),
  redirectUri: 'https://your-app.example/oauth/garmin-business',
});
const engine = createCloudEngine({
  providers: [provider],
  store,
  authorize: applicationHealthPolicy,
});
const flow = await engine.beginAuthorization({
  principalId: ownerId,
  target: {
    id: 'my-garmin-business-link',
    providerId: 'garmin-business',
    ownerId,
    targetUserId: participantId,
    environment: 'production',
  },
});
// Navigate the consenting user to flow.authorizationUrl.
// In the registered server callback, bind the session's principalId and validate
// the returned error/code/state before calling completeAuthorization:
const account = await engine.completeAuthorization({
  principalId: ownerId,
  providerId: 'garmin-business',
  state: callbackState,
  code: callbackCode,
});
```

The host authorizer must check owner, participant, action and selected metric;
callback principal IDs come from the authenticated host session. An optional
expected `providerUserId` must match the upstream identity. The Business ID is an
opaque API identifier, distinct from the Personal API's numeric subject. Do not
infer a shared identity from display names, token strings or Personal key parts.

Constructing/linking starts no scheduler or data collection. An explicit
`enqueue`/`runDue` can read the account/permission snapshots. Optional schedules
check these control records only; they do not create a Starter history poller.

## Public wire contract

| Logical operation | Method / URL |
| --- | --- |
| User authorization | GET `https://connect.garmin.com/oauth2Confirm` |
| Code exchange | POST `https://connectapi.garmin.com/di-oauth2-service/oauth/token` |
| Refresh rotation | POST the same token URL with `grant_type=refresh_token` |
| Stable API identity | GET `https://apis.garmin.com/wellness-api/rest/user/id` |
| User permissions | GET `https://apis.garmin.com/wellness-api/rest/user/permissions` |
| Remove remote registration | DELETE `https://apis.garmin.com/wellness-api/rest/user/registration` |

PKCE S256 and a single-use state are always enabled. The redirect must be HTTPS,
have no credentials/fragment, and match the configured callback. No downgrade or
password/session fallback is implemented. Secret and code/verifier parameters
are form-encoded in the token POST body, never put in the query string or logs.
Run token exchange/refresh in the trusted server host. The reference does not
support CORS preflight; compiling this modular ESM for browsers does not authorize
putting the Business client secret in a browser bundle. This implementation uses
an HTTPS callback rather than promising native custom-scheme callback support.

Garmin's four published token scopes are `PARTNER_WRITE`, `PARTNER_READ`,
`CONNECT_READ`, `CONNECT_WRITE`. The authorization request omits `scope`, because
the reference describes these as fixed. The engine keeps that ceiling internally
and accepts only documented returned scopes. No custom scopes, app-product grants
or user permissions are invented from these broad token labels.

Returned `access_token`, `refresh_token`, `token_type`, `expires_in`, `scope`,
`refresh_token_expires_in` and other token metadata are handled explicitly. Access
and refresh secrets are encrypted credential fields. Other fields such as `jti`,
the original expiry durations and future metadata remain encrypted provider data;
they are not part of public account/status records.

Host HMAC metadata binds credentials, expiries and scope ceilings to this provider
ID/client ID/client secret. Forged bearer imports or edited saved metadata fail
before data requests. Keep these settings stable across host instances and
restarts. Changing the client secret/provider identity needs explicit reconnection
or a future trusted migration flow; arbitrary bearer injection is not supported.

## Expiry and durable rotation

The PDF's prose says access tokens last three months, while its examples declare
`expires_in: 86400` with a roughly three-month refresh lifetime. The adapter uses
the actual numeric response durations and records the originals. It does not
assume a 90-day access-token lifetime or silently fill absent expiry metadata.
The PDF's example JSON has typographic errors; actual responses must be valid
JSON with the documented field types. No malformed-JSON fallback is enabled.

Default `refreshLeewaySeconds` is 600, following the published recommendation;
range 0–3,600. For a short token the deduction is bounded to half its lifetime.
The effective access expiry is also bounded by the refresh deadline. An expired
refresh credential requires reauthorization. New access grants must include a
new refresh token; silent reuse is rejected.

The cloud engine marks rotation before the non-idempotent request, persists the
new grant before verification, then rechecks the upstream subject and permissions.
A throttled verification resumes using the saved rotated credential. A network
failure with uncertain rotation state requires reauthorization rather than
replaying an already-consumed code/refresh token. App/account quotas, HTTP429,
Retry-After, request deadlines and no-redirect/no-cookie rules remain enforced by
the existing [cloud engine](../api/CLOUD.md).

## Permissions and records

`account` stores the complete identity response at ID `current`. `permissions`
stores `{ permissions: originalArray }` at ID `current`. Missing/removed grants
can be observed by rereading the permission snapshot. Unknown permission strings,
array order and duplicate entries are retained. Malformed shapes fail rather
than being converted into empty consent. Tokens are never included in either
record. Normal cloud source metadata retains the owner/participant, account,
generation and provider subject.

The public permission examples include:

| Permission | Product relationship to confirm in the approved reference |
| --- | --- |
| `ACTIVITY_EXPORT` | Consented activity export |
| `HEALTH_EXPORT` | Consented health data |
| `MCT_EXPORT` | Consented menstrual-cycle tracking data |
| `WORKOUT_IMPORT` | Training/workout writes |
| `COURSE_IMPORT` | Course writes |

These are distinct from fixed OAuth scopes. An OAuth token with a WRITE label is
not consent to publish workouts/courses. Permission loss does not change the
fixed token scope list. The host must use the current actual permissions and
product entitlements when future data adapters are enabled. This module exposes
no sensor metrics to which a missing permission could accidentally grant access.

`pollIntervalMs` defaults to one hour, range one minute to one year. The default
**local conservative budget** is 60 requests/minute, 2,000/day and concurrency
one; this is not a published Garmin quota. Override `rate` only against the actual
application policy. SQLite work runs in its existing worker; these low-rate HTTP
operations need no extra processing worker or busy polling loop.

## Explicit upstream disconnect

`createGarminBusinessAccountClient({ request, accessToken })` exposes `identity()`,
`permissions()` and `deleteRegistration(expectedUserId)`. The request hook must
provide the same owner/participant authorization, fixed origins, deadlines,
response limits and quota accounting as the engine. It must never follow redirects
or expose credentials in browser storage/logs.

The deletion method rereads identity and checks `expectedUserId` before the
documented DELETE. Empty successful acknowledgements are accepted. No health
history is fetched and no registration is deleted by construction/linking.

Garmin's public specification requires remote registration removal when an app
provides its own disconnect/account-delete flow. The generic `engine.disconnect`
only removes local access. In the host's explicitly authorized disconnect flow,
invoke remote deletion while the valid token is still available, then remove the
local link and apply the user's requested retention/deletion policy. If the
network is unavailable, stop local collection immediately and retain a clearly
tracked remote-removal obligation under the host's policy. Local removal must not
be presented as a successful upstream deregistration. This module does not add
an application account-delete endpoint or automatic remote side effect.

## Coverage gates and remaining work

The [current portal](https://developerportal.garmin.com/developer-programs/connect-developer-api)
advertises Starter push-only delivery, no historical backfill and up to 1,000
connected users. Enterprise permits push or ping/pull and tailored historical
access. The account-control GETs above are not a workaround for those limits.

The full [Start Guide / API documentation](https://developerportal.garmin.com/developer-programs/programs-docs)
returned HTTP403 without an approved portal session. The public feature pages
describe products, but do not specify usable data routes, schemas, callback
authentication/replay/acknowledgement rules, quota amounts or exact retention.
The audit keeps these surfaces explicitly gated:

- Health: daily/intraday summaries and returned HR, sleep, stress, oxygen,
  Body Battery, respiration, steps/intensity/calories, body composition/BP,
  epoch data, device/status/quality information and Enterprise beat intervals.
- Activity: summaries/details/workouts and permitted FIT/GPX/TCX/files.
- Women's health: cycle schedules, phases and pregnancy-related records.
- Edits/deletions, device inventories/logs, exports, backfill and data retention.
- Push/ping subscriptions, `User_Permission` change notifications and lifecycle
  callbacks. A payload user ID alone never authenticates a callback.
- Training/courses and Enterprise Golf require separate verified product contracts.

No undocumented callback parser, HMAC scheme, callback-URL fetch, webhook server
or data-history endpoint is created. `verifyWebhook` is absent, unknown metrics
are rejected, and the two current control metrics reject object notifications or
history cursors. Personal endpoints/credentials and old OAuth1 examples are not
substitutes for Business access.

## Validation

20 new tests use synthetic OAuth/HTTP and actual encrypted SQLite workers:
PKCE/state/scope omission, identity/permission changes, exact opaque subject
binding, early expiry/rotation/refresh deadlines, tamper resistance, quota gates,
post-rotation verification recovery, explicit deletion and local-disconnect
boundaries. Strict ESM/declarations and public consumer compilation pass. The full
suite has 461 JavaScript tests. Business credentials, live consent/callbacks/data,
application entitlement checks and physical devices remain unverified.

Run `node examples/garmin-business.mjs` for a completely synthetic SQLite example.
`npm run check:package` checks actual dry-run package contents for excluded build,
database/research files and embedded Garmin Personal credential strings. It never
prints matching credential values. No prior test key is used by these examples,
tests, docs or package artifacts.
