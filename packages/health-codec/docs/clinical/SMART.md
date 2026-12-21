# SMART authorization and efficient token reuse

<!-- guide navigation -->
[All guides](../README.md) · [Drivers](../../src/integrations/README.md) · [Examples](../../examples/README.md) · [API reference](../api/API.md)
<!-- end guide navigation -->

Public import: **`health-codec/clinical/smart`**. Implements pinned-origin SMART configuration discovery, S256 PKCE authorization-code requests, refresh-token exchange and signed backend token requests. No login window, account creation, key registration, automatic storage, EHR registry discovery or background polling runs at construction/import.

```js
import {
  createSmartClient,
  createSmartTokenProvider,
} from 'health-codec/clinical/smart';
import { createFhirClient } from 'health-codec/clinical/fhir';

const auth = createSmartClient({ baseUrl, clientId: registeredClientId });
const access = createSmartTokenProvider({
  obtain: (signal) =>
    auth.backendToken(
      {
        scopes: grantedBackendScopes,
        privateKey,
        kid,
        algorithm: 'RS384',
      },
      { signal },
    ),
});
const clinic = createFhirClient({
  baseUrl,
  getAccessToken: access.getAccessToken,
});
```

The private key and backend scopes are host-owned and provisioned for this specific EHR/account/site. Keep a backend key in the backend, not a browser bundle. Public key/JWKS registration and vendor/site approval are external prerequisites; this helper grants no entitlement. ES384/P-384 is also supported. OAuth scopes use the exact syntax/version authorized by the server; no automatic conversion of `.read` into `.rs` or broadening of scopes is attempted.

## Interactive authorization

```js
const pending = await auth.begin({
  redirectUri: registeredRedirectUri,
  scopes: ['launch/patient', 'patient/Observation.rs'],
});
// Host persists pending.transaction in its protected session store,
// then navigates/opens pending.authorizationUrl through its chosen UI.

// After callback in that same auth instance:
const tokens = await auth.exchange({
  code: callbackCode,
  state: callbackState,
});
```

For a full navigation/server restart, restore **only** the trusted transaction recovered from your protected session store with `auth.restore(savedTransaction)` before exchange. The record contains a sensitive PKCE verifier. Do not accept it from an untrusted callback query or local network request. The host must atomically consume its persistent session record, bind the browser/user session and reject duplicate callback parameters. Library state is one-use within an instance; it is not distributed persistence or a complete application session manager.

`begin` uses 256-bit random state/verifier, S256 and the exact configured FHIR audience including a trailing slash when supplied. The host may pass an explicit EHR `launch` value. There is no plain-PKCE downgrade; an explicitly plain-only server is rejected. If earlier discovery omits code-challenge advertisement, the request still uses S256 and server support must be verified. Redirects support HTTPS or explicitly enabled HTTP loopback; native custom URI schemes are not implemented. OpenID `id_token` is returned **opaque and unverified**. No patient/user identity is inferred from its claims; use a complete OIDC verifier for login identity.

## Native methods and token outputs

| Method | Output / semantics |
| --- | --- |
| `discover({signal}?)` | Complete SMART JSON configuration; pinned/frozen endpoints and advertised arrays, cached after success |
| `begin({redirectUri,scopes,launch?},{signal}?)` | Authorization URL and sensitive serializable transaction, expiring after 10min |
| `restore(transaction)` | Validate issuer/client/verifier/expiry and restore a trusted host-stored pending record |
| `exchange({code,state},{signal}?)` | Consume matching state before token exchange, retain granted token response/context |
| `refresh({refreshToken,scopes?},{signal}?)` | Explicit refresh request; replacement token/scopes remain in the response |
| `backendToken({scopes,privateKey,kid,algorithm},{signal}?)` | Private-key-JWT `client_credentials`; requires discovery's matching advertised method/algorithm |
| `close()` | Abort pending transport, invalidate local transactions and prevent cached-discovery reuse |

Token results contain native `data`/`raw` (same complete object) and `receivedAt`. Expected fields include `access_token`, `token_type`, optional `expires_in`, `refresh_token`, granted `scope`, `patient`, `encounter`, `fhirUser`, opaque `id_token`, plus unknown native extensions. These are not claims that each vendor provides all fields. No refresh token is automatically persisted; host token rotation/persistence occurs around its explicit request. Errors remain bounded and their messages omit credentials/URLs.

Client authentication supports public (`none`), explicit `secret-basic` with form-encoded Basic credentials, or host `private-key-jwt` assertions. `createSmartAssertion` can sign a registered-key assertion through WebCrypto: RS384 requires a2048–8192-bit private RSA/SHA384 signing key; ES384 requires P-384. JWT `iss`/`sub` bind the client, `aud` binds the discovered token endpoint, expiry is 5min, and `jti` is independently random. Private material is never serialized, persisted or logged by the helper. Public key registration, server trust, host clock and tenant/scopes are still the host's responsibilities.

## Efficient, bounded token provider

`createSmartTokenProvider({obtain,timeoutMs?})` supplies `getAccessToken(signal?)`, `invalidate()` and `close()`. Bind each provider to one approved site/account/scope/key set. The callback can obtain a backend token or perform your host's refresh flow and persist rotated refresh tokens before returning. Reads share one in-flight renewal and reuse a declared token lifetime with a small expiry margin; there is no signing/request per sample, idle renewal timer or periodic polling. Missing lifetimes are not cached indefinitely. Each owned renewal has a15s default deadline (100 ms–120s).

Canceling one waiting read detaches that waiter without canceling another reader's renewal. Invalidating or closing aborts the owned renewal and prevents a late stale response restoring the cache. No automatic401 replay, relogin, credential fallback or persistent cache is added. Explicitly close both the provider and auth/client when their owning application session ends. The host can invalidate on a known account/scope change.

Discovery only trusts the configured FHIR origin plus explicit `allowedOAuthOrigins`; an EHR cannot cause tokens to be posted to an arbitrary newly advertised origin. Every request disables redirects/cookies/cache/referrers. Discovery/token JSON is capped at 64 KiB, with the common JSON/deadline limits. Pending transactions are capped at 8 and consumed-state replay entries at 256, expiring lazily after their bounded lifetime; no cleanup timer is needed. Concurrent uncached discovery calls retain independent cancellation rather than sharing one caller's signal.

Sources: [SMART2.2 app launch](https://hl7.org/fhir/smart-app-launch/STU2.2/app-launch.html), [backend services](https://hl7.org/fhir/smart-app-launch/STU2.2/backend-services.html), [asymmetric client authentication](https://hl7.org/fhir/smart-app-launch/STU2.2/client-confidential-asymmetric.html). [Synthetic auth/WebCrypto/cache tests](../../tests/smart.test.mjs) and [strict public consumer hints](../../tests/consumer-clinical.ts) validate implementation boundaries, not Epic/other-site registration or live clinical access. Dynamic registration, OIDC verification, token introspection/revocation, vendor-specific grants and deployment conformance remain future work.
