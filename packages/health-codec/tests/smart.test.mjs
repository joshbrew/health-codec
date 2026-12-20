import test from "node:test";
import assert from "node:assert/strict";
import {
  createSmartClient,
  createSmartAssertion,
  createSmartTokenProvider,
} from "../dist/clinical/smart.js";
const base = "https://clinic.example/FHIR/R4/",
  clientId = "registered-app",
  config = {
    authorization_endpoint: "https://clinic.example/oauth/authorize",
    token_endpoint: "https://clinic.example/oauth/token",
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["private_key_jwt"],
    token_endpoint_auth_signing_alg_values_supported: ["RS384", "ES384"],
    capabilities: ["launch-ehr", "client-public"],
  };
const json = (data) =>
    new Response(JSON.stringify(data), {
      headers: { "content-type": "application/json" },
    }),
  token = {
    access_token: "synthetic-access",
    token_type: "Bearer",
    expires_in: 300,
    refresh_token: "synthetic-refresh",
    scope: "patient/Observation.rs",
    patient: "p1",
    encounter: "e1",
    id_token: "opaque-not-verified",
  };
function mock(metadata = config, options = {}) {
  const calls = [];
  const client = createSmartClient({
    baseUrl: base,
    clientId,
    ...options,
    fetch: async (url, init) => {
      calls.push({ url: new URL(url), init });
      return json(
        new URL(url).pathname.endsWith("smart-configuration")
          ? metadata
          : token,
      );
    },
  });
  return { client, calls };
}
test("SMART construction is inert; discovery is cached after endpoint pinning and its security fields cannot be mutated", async () => {
  const m = mock();
  assert.equal(m.calls.length, 0);
  const c = await m.client.discover();
  assert.equal(m.calls.length, 1);
  assert.throws(() => {
    c.token_endpoint = "https://evil.example/token";
  });
  assert.throws(() => c.code_challenge_methods_supported.push("plain"));
  assert.strictEqual(await m.client.discover(), c);
  assert.equal(m.calls.length, 1);
});
test("authorization uses random state, S256, exact trailing-slash audience, explicit launch and registered redirect", async () => {
  const m = mock(),
    r = await m.client.begin({
      redirectUri: "https://app.example/return",
      scopes: ["launch", "patient/Observation.rs"],
      launch: "host-launch",
    }),
    u = new URL(r.authorizationUrl);
  assert.equal(u.searchParams.get("aud"), base);
  assert.equal(u.searchParams.get("launch"), "host-launch");
  assert.equal(u.searchParams.get("code_challenge_method"), "S256");
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(r.transaction.codeVerifier),
  );
  assert.equal(
    u.searchParams.get("code_challenge"),
    Buffer.from(digest).toString("base64url"),
  );
  assert.equal(r.transaction.state.length, 43);
  assert.notEqual(r.transaction.state, r.transaction.codeVerifier);
});
test("unknown state and code replay fail before sending a token request; valid code exchange retains granted context", async () => {
  const m = mock(),
    r = await m.client.begin({
      redirectUri: "https://app.example/return",
      scopes: ["patient/Observation.rs"],
    });
  await assert.rejects(
    m.client.exchange({ state: "wrong", code: "code" }),
    (e) => e.code === "state",
  );
  assert.equal(m.calls.length, 1);
  const t = await m.client.exchange({
      state: r.transaction.state,
      code: "synthetic-code",
    }),
    body = new URLSearchParams(m.calls[1].init.body);
  assert.equal(body.get("code_verifier"), r.transaction.codeVerifier);
  assert.equal(body.get("redirect_uri"), "https://app.example/return");
  assert.equal(t.data.patient, "p1");
  assert.equal(t.data.id_token, "opaque-not-verified");
  await assert.rejects(
    m.client.exchange({ state: r.transaction.state, code: "replay" }),
  );
  assert.throws(() => m.client.restore(r.transaction));
  assert.equal(m.calls.length, 2);
});
test("redirect navigation can restore a trusted serialized transaction, but wrong issuer/client/expiry/verifier are rejected", async () => {
  const m = mock(),
    r = await m.client.begin({
      redirectUri: "https://app.example/return",
      scopes: ["launch/patient"],
    });
  const n = mock();
  n.client.restore(JSON.parse(JSON.stringify(r.transaction)));
  assert.equal(
    (await n.client.exchange({ state: r.transaction.state, code: "synthetic" }))
      .data.access_token,
    "synthetic-access",
  );
  for (const change of [
    { baseUrl: "https://wrong.example/" },
    { clientId: "wrong" },
    { expiresAt: 0 },
    { codeVerifier: "short" },
    { state: "short" },
  ])
    assert.throws(() => mock().client.restore({ ...r.transaction, ...change }));
});
test("discovered OAuth origins require explicit approval and credentials are never sent to a rejected origin", async () => {
  const metadata = { ...config, token_endpoint: "https://auth.example/token" };
  const a = mock(metadata);
  await assert.rejects(a.client.discover(), (e) => e.code === "origin");
  assert.equal(a.calls.length, 1);
  const b = mock(metadata, { allowedOAuthOrigins: ["https://auth.example"] });
  await b.client.refresh({ refreshToken: "synthetic-refresh" });
  assert.equal(b.calls[1].url.origin, "https://auth.example");
  assert.equal(b.calls[1].init.credentials, "omit");
  assert.equal(b.calls[1].init.redirect, "error");
});
test("refresh preserves replacement tokens and explicit requested scopes without inventing ID-token identity", async () => {
  const m = mock();
  const r = await m.client.refresh({
    refreshToken: "original-refresh",
    scopes: ["patient/Observation.rs"],
  });
  const b = new URLSearchParams(m.calls[1].init.body);
  assert.equal(b.get("grant_type"), "refresh_token");
  assert.equal(b.get("refresh_token"), "original-refresh");
  assert.equal(b.get("scope"), "patient/Observation.rs");
  assert.equal(r.data.refresh_token, "synthetic-refresh");
  assert.equal(r.claims, undefined);
});
test("secret-basic form encoding handles special credentials without placing them in the token URL", async () => {
  const m = mock(config, {
    authentication: { type: "secret-basic", secret: "secret:+ space" },
  });
  await m.client.refresh({ refreshToken: "synthetic" });
  const auth = m.calls[1].init.headers.get("authorization"),
    decoded = Buffer.from(auth.slice(6), "base64").toString();
  assert.equal(decoded, "registered-app:secret%3A%2B+space");
  assert.equal(m.calls[1].url.search, "");
  assert.equal(
    new URLSearchParams(m.calls[1].init.body).get("client_id"),
    null,
  );
});
for (const algorithm of ["RS384", "ES384"])
  test(`actual WebCrypto ${algorithm} backend assertion is verifiable, short-lived, unique and bound to the token endpoint`, async () => {
    const rsa = algorithm === "RS384",
      keys = await crypto.subtle.generateKey(
        rsa
          ? {
              name: "RSASSA-PKCS1-v1_5",
              modulusLength: 2048,
              publicExponent: Uint8Array.of(1, 0, 1),
              hash: "SHA-384",
            }
          : { name: "ECDSA", namedCurve: "P-384" },
        false,
        ["sign", "verify"],
      ),
      m = mock();
    const result = await m.client.backendToken({
      scopes: ["system/Observation.rs"],
      privateKey: keys.privateKey,
      kid: "registered-key",
      algorithm,
    });
    assert.equal(result.data.access_token, "synthetic-access");
    const body = new URLSearchParams(m.calls[1].init.body),
      jwt = body.get("client_assertion"),
      [h, p, s] = jwt.split("."),
      header = JSON.parse(Buffer.from(h, "base64url")),
      claims = JSON.parse(Buffer.from(p, "base64url"));
    assert.equal(header.alg, algorithm);
    assert.equal(claims.iss, clientId);
    assert.equal(claims.sub, clientId);
    assert.equal(claims.aud, config.token_endpoint);
    assert.equal(claims.exp - claims.iat, 300);
    assert.equal(claims.jti.length, 43);
    const valid = await crypto.subtle.verify(
      rsa ? "RSASSA-PKCS1-v1_5" : { name: "ECDSA", hash: "SHA-384" },
      keys.publicKey,
      Buffer.from(s, "base64url"),
      Buffer.from(h + "." + p),
    );
    assert.equal(valid, true);
    if (!rsa) assert.equal(Buffer.from(s, "base64url").length, 96);
  });
test("unsupported backend algorithm/key and explicit plain-only PKCE discovery do not produce misleading auth requests", async () => {
  const a = mock({ ...config, code_challenge_methods_supported: ["plain"] });
  await assert.rejects(
    a.client.begin({
      redirectUri: "https://app.example/return",
      scopes: ["patient/Observation.rs"],
    }),
    (e) => e.code === "unsupported",
  );
  assert.equal(a.calls.length, 1);
  const b = mock({
    ...config,
    token_endpoint_auth_methods_supported: ["none"],
  });
  await assert.rejects(
    b.client.backendToken({
      scopes: ["system/Observation.rs"],
      privateKey: {},
      kid: "k",
      algorithm: "RS384",
    }),
    (e) => e.code === "unsupported",
  );
  assert.equal(b.calls.length, 1);
  await assert.rejects(
    createSmartAssertion({
      clientId,
      tokenEndpoint: config.token_endpoint,
      privateKey: { type: "public", usages: [] },
      kid: "k",
      algorithm: "RS384",
    }),
  );
});
test("pending transactions and completed-state replay memory are bounded, and close invalidates even cached discovery", async () => {
  const m = mock();
  for (let i = 0; i < 8; i++)
    await m.client.begin({
      redirectUri: "https://app.example/return",
      scopes: ["launch/patient"],
    });
  await assert.rejects(
    m.client.begin({
      redirectUri: "https://app.example/return",
      scopes: ["launch/patient"],
    }),
    (e) => e.code === "capacity",
  );
  m.client.close();
  await assert.rejects(m.client.discover(), (e) => e.code === "closed");
  await assert.rejects(
    m.client.refresh({ refreshToken: "synthetic" }),
    (e) => e.code === "closed",
  );
});
test("token request deadline includes a stalled host assertion signer and sends no subsequent token request", async () => {
  const m = mock(config, {
    timeoutMs: 100,
    authentication: {
      type: "private-key-jwt",
      createAssertion: () => new Promise(() => {}),
    },
  });
  await assert.rejects(
    m.client.refresh({ refreshToken: "synthetic" }),
    (e) => e.code === "deadline",
  );
  assert.equal(m.calls.length, 1);
});
test("demand-only token provider shares one renewal, caches only a declared lifetime and creates no idle polling", async () => {
  let calls = 0;
  const provider = createSmartTokenProvider({
    obtain: async () => {
      calls++;
      return { data: token, receivedAt: Date.now() };
    },
  });
  assert.equal(calls, 0);
  const values = await Promise.all(
    Array.from({ length: 10 }, () => provider.getAccessToken()),
  );
  assert.ok(values.every((v) => v === token.access_token));
  assert.equal(calls, 1);
  await provider.getAccessToken();
  assert.equal(calls, 1);
  provider.invalidate();
  await provider.getAccessToken();
  assert.equal(calls, 2);
  provider.close();
  await assert.rejects(provider.getAccessToken(), (e) => e.code === "closed");
});
test("canceling one token waiter leaves another authorized waiter alive, and invalidate blocks a late stale credential", async () => {
  let complete;
  const provider = createSmartTokenProvider({
    obtain: () =>
      new Promise((resolve) => {
        complete = resolve;
      }),
  });
  const abort = new AbortController(),
    a = provider.getAccessToken(abort.signal),
    b = provider.getAccessToken();
  await Promise.resolve();
  abort.abort();
  await assert.rejects(a, (e) => e.code === "aborted");
  complete({ data: token, receivedAt: Date.now() });
  assert.equal(await b, token.access_token);
  provider.invalidate();
  const pending = provider.getAccessToken();
  await Promise.resolve();
  provider.invalidate();
  await assert.rejects(pending);
  complete({ data: token, receivedAt: Date.now() });
  provider.close();
});
test("token provider applies its own renewal deadline, and a missing server lifetime never becomes an indefinite cached token", async () => {
  const stalled = createSmartTokenProvider({
    timeoutMs: 100,
    obtain: () => new Promise(() => {}),
  });
  await assert.rejects(stalled.getAccessToken(), (e) => e.code === "deadline");
  stalled.close();
  let count = 0;
  const provider = createSmartTokenProvider({
    obtain: async () => {
      count++;
      return {
        data: { access_token: "synthetic", token_type: "Bearer" },
        receivedAt: Date.now(),
      };
    },
  });
  await provider.getAccessToken();
  await provider.getAccessToken();
  assert.equal(count, 2);
  provider.close();
});
