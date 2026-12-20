import {
  clinicalHttp,
  clinicalUrl,
  clinicalAbortable,
  cleanText,
  jsonObject,
  boundedInteger,
  FhirError,
  type ClinicalHttpOptions,
  type ClinicalRequest,
} from "./http.js";
export interface SmartConfiguration {
  readonly authorization_endpoint?: string;
  readonly token_endpoint: string;
  readonly capabilities?: readonly string[];
  readonly scopes_supported?: readonly string[];
  readonly code_challenge_methods_supported?: readonly string[];
  readonly token_endpoint_auth_methods_supported?: readonly string[];
  readonly token_endpoint_auth_signing_alg_values_supported?: readonly string[];
  readonly [extension: string]: unknown;
}
export interface SmartToken {
  readonly access_token: string;
  readonly token_type: string;
  readonly expires_in?: number;
  readonly refresh_token?: string;
  readonly scope?: string;
  readonly patient?: string;
  readonly encounter?: string;
  readonly fhirUser?: string;
  /** Opaque token only. OIDC signature/issuer/audience/nonce verification is NOT implemented; do not infer identity from it. */
  readonly id_token?: string;
  readonly [extension: string]: unknown;
}
export interface SmartTransaction {
  readonly baseUrl: string;
  readonly clientId: string;
  readonly redirectUri: string;
  readonly state: string;
  readonly codeVerifier: string;
  readonly scope: string;
  readonly expiresAt: number;
}
export type SmartAuthentication =
  | { readonly type: "none" }
  | { readonly type: "secret-basic"; readonly secret: string }
  | {
      readonly type: "private-key-jwt";
      readonly createAssertion: (audience: string) => Promise<string>;
    };
export interface SmartClientOptions extends ClinicalHttpOptions {
  readonly baseUrl: string;
  readonly clientId: string;
  /** Extra OAuth origins explicitly approved by the host; same FHIR origin is always allowed. No discovery-driven arbitrary origin trust. */
  readonly allowedOAuthOrigins?: readonly string[];
  readonly authentication?: SmartAuthentication;
}
const encode = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
function scopes(values: readonly string[]) {
  if (
    !Array.isArray(values) ||
    !values.length ||
    values.length > 128 ||
    new Set(values).size !== values.length ||
    values.some(
      (s) =>
        typeof s !== "string" ||
        !s.length ||
        s.length > 256 ||
        /[^\x21\x23-\x5b\x5d-\x7e]/.test(s),
    )
  )
    throw new FhirError("input");
  return values.join(" ");
}
/** WebCrypto SMART private-key assertion. Key stays host-owned; public-key registration/JWKS hosting is external. */
export async function createSmartAssertion(options: {
  readonly clientId: string;
  readonly tokenEndpoint: string;
  readonly privateKey: CryptoKey;
  readonly kid: string;
  readonly algorithm: "RS384" | "ES384";
  readonly allowHttpLoopback?: boolean;
}) {
  const clientId = cleanText(options.clientId, 1024),
    kid = cleanText(options.kid, 256),
    aud = clinicalUrl(options.tokenEndpoint, options.allowHttpLoopback).href,
    key = options.privateKey;
  if (!key || key.type !== "private" || !key.usages.includes("sign"))
    throw new FhirError("input");
  let algorithm: AlgorithmIdentifier | EcdsaParams;
  if (options.algorithm === "RS384") {
    const a = key.algorithm as RsaHashedKeyAlgorithm;
    if (
      a.name !== "RSASSA-PKCS1-v1_5" ||
      a.hash?.name !== "SHA-384" ||
      a.modulusLength < 2048 ||
      a.modulusLength > 8192
    )
      throw new FhirError("input");
    algorithm = "RSASSA-PKCS1-v1_5";
  } else if (options.algorithm === "ES384") {
    const a = key.algorithm as EcKeyAlgorithm;
    if (a.name !== "ECDSA" || a.namedCurve !== "P-384")
      throw new FhirError("input");
    algorithm = { name: "ECDSA", hash: "SHA-384" };
  } else throw new FhirError("input");
  const now = Math.floor(Date.now() / 1000),
    header = { typ: "JWT", alg: options.algorithm, kid },
    claims = {
      iss: clientId,
      sub: clientId,
      aud,
      iat: now,
      exp: now + 300,
      jti: random(),
    },
    text = new TextEncoder(),
    signing =
      encode(text.encode(JSON.stringify(header))) +
      "." +
      encode(text.encode(JSON.stringify(claims)));
  try {
    const signature = new Uint8Array(
      await crypto.subtle.sign(algorithm, key, text.encode(signing)),
    );
    if (options.algorithm === "ES384" && signature.length !== 96)
      throw new FhirError("protocol");
    return signing + "." + encode(signature);
  } catch (error) {
    if (error instanceof FhirError) throw error;
    throw new FhirError("protocol");
  }
}
/** SMART discovery/PKCE, refresh and backend-token requests. Explicit state ownership; no browser navigation, persistent token store, polling or implicit retries. */
export function createSmartClient(options: SmartClientOptions) {
  options = { ...options };
  const base = clinicalUrl(options.baseUrl, options.allowHttpLoopback),
    audience = base.href;
  if (base.search) throw new FhirError("input");
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const clientId = cleanText(options.clientId, 1024),
    http = clinicalHttp({
      ...options,
      maxResponseBytes: Math.min(options.maxResponseBytes ?? 65536, 65536),
    }),
    approved = new Set([base.origin]),
    pending = new Map<string, Readonly<SmartTransaction>>(),
    used = new Map<string, number>();
  let closed = false;
  for (const value of options.allowedOAuthOrigins ?? []) {
    const url = clinicalUrl(value, options.allowHttpLoopback);
    if (url.pathname !== "/" || url.search) throw new FhirError("input");
    approved.add(url.origin);
  }
  const auth = options.authentication
    ? { ...options.authentication }
    : { type: "none" as const };
  if (
    !["none", "secret-basic", "private-key-jwt"].includes(auth.type) ||
    (auth.type === "secret-basic" && !cleanText(auth.secret, 8192)) ||
    (auth.type === "private-key-jwt" &&
      typeof auth.createAssertion !== "function")
  )
    throw new FhirError("input");
  const endpoint = (value: string) => {
    const url = clinicalUrl(value, options.allowHttpLoopback);
    if (!approved.has(url.origin)) throw new FhirError("origin");
    return url;
  };
  let cached: Readonly<SmartConfiguration> | undefined;
  const check = (request: ClinicalRequest = {}) => {
    if (closed) throw new FhirError("closed");
    if (request.signal?.aborted) throw new FhirError("aborted");
  };
  async function discover(
    request: ClinicalRequest = {},
  ): Promise<Readonly<SmartConfiguration>> {
    check(request);
    if (cached) return cached;
    const response = await http.request(
        new URL(".well-known/smart-configuration", base),
        {},
        request,
      ),
      data = jsonObject(response.data);
    endpoint(cleanText(data.token_endpoint));
    if (data.authorization_endpoint !== undefined)
      endpoint(cleanText(data.authorization_endpoint));
    for (const field of [
      "capabilities",
      "scopes_supported",
      "code_challenge_methods_supported",
      "token_endpoint_auth_methods_supported",
      "token_endpoint_auth_signing_alg_values_supported",
    ])
      if (
        data[field] !== undefined &&
        (!Array.isArray(data[field]) ||
          (data[field] as unknown[]).length > 4096 ||
          (data[field] as unknown[]).some(
            (s) => typeof s !== "string" || s.length > 1024,
          ))
      )
        throw new FhirError("protocol");
    // Snapshot endpoints and advertised arrays; consumer mutation cannot redirect a later token exchange.
    for (const value of Object.values(data))
      if (Array.isArray(value)) Object.freeze(value);
    cached = Object.freeze(data) as unknown as Readonly<SmartConfiguration>;
    return cached;
  }
  async function token(
    body: URLSearchParams,
    request: ClinicalRequest = {},
    override?: SmartAuthentication,
  ) {
    const config = await discover(request),
      url = endpoint(config.token_endpoint),
      selected = override ?? auth,
      headers = new Headers({
        "content-type": "application/x-www-form-urlencoded",
      });
    if (selected.type === "secret-basic") {
      const encodeForm = (v: string) =>
        new URLSearchParams({ v }).toString().slice(2);
      headers.set(
        "authorization",
        "Basic " +
          btoa(
            encodeForm(clientId) +
              ":" +
              encodeForm(cleanText(selected.secret, 8192)),
          ),
      );
    } else body.set("client_id", clientId);
    const r = await http.request(
      url,
      { method: "POST", headers },
      request,
      undefined,
      async () => {
        if (selected.type === "private-key-jwt") {
          body.set(
            "client_assertion_type",
            "urn:ietf:params:oauth:client-assertion-type:jwt-bearer",
          );
          body.set(
            "client_assertion",
            cleanText(await selected.createAssertion(url.href), 32768),
          );
        }
        return { body };
      },
    );
    const data = r.data;
    if (
      typeof data.access_token !== "string" ||
      !data.access_token.length ||
      data.access_token.length > 32768 ||
      typeof data.token_type !== "string" ||
      data.token_type.toLowerCase() !== "bearer"
    )
      throw new FhirError("protocol");
    if (data.expires_in !== undefined)
      boundedInteger(data.expires_in as number, 0, 31536000);
    for (const key of [
      "refresh_token",
      "scope",
      "patient",
      "encounter",
      "fhirUser",
      "id_token",
    ])
      if (data[key] !== undefined && typeof data[key] !== "string")
        throw new FhirError("protocol");
    return Object.freeze({
      data: data as unknown as SmartToken,
      raw: data as unknown as SmartToken,
      receivedAt: Date.now(),
    });
  }
  const sweep = () => {
    for (const [state, tx] of pending)
      if (tx.expiresAt <= Date.now()) pending.delete(state);
    for (const [state, expiry] of used)
      if (expiry <= Date.now()) used.delete(state);
  };
  function restore(tx: SmartTransaction) {
    check();
    sweep();
    if ((pending.size >= 8 && !pending.has(tx?.state)) || used.size >= 256)
      throw new FhirError("capacity");
    if (
      !tx ||
      tx.baseUrl !== audience ||
      tx.clientId !== clientId ||
      !Number.isSafeInteger(tx.expiresAt) ||
      tx.expiresAt <= Date.now() ||
      tx.expiresAt > Date.now() + 600000 ||
      !/^[A-Za-z0-9_-]{43}$/.test(tx.state) ||
      !/^[A-Za-z0-9._~-]{43,128}$/.test(tx.codeVerifier) ||
      used.has(tx.state)
    )
      throw new FhirError("state");
    clinicalUrl(tx.redirectUri, options.allowHttpLoopback);
    scopes(tx.scope.split(" "));
    if (pending.has(tx.state)) throw new FhirError("state");
    pending.set(tx.state, Object.freeze({ ...tx }));
  }
  return Object.freeze({
    discover,
    async begin(
      input: {
        readonly redirectUri: string;
        readonly scopes: readonly string[];
        readonly launch?: string;
      },
      request: ClinicalRequest = {},
    ) {
      const config = await discover(request);
      if (
        !config.authorization_endpoint ||
        (config.code_challenge_methods_supported &&
          !config.code_challenge_methods_supported.includes("S256"))
      )
        throw new FhirError("unsupported");
      const redirectUri = clinicalUrl(
          input.redirectUri,
          options.allowHttpLoopback,
        ).href,
        state = random(),
        codeVerifier = random(),
        scope = scopes(input.scopes),
        transaction = Object.freeze({
          baseUrl: audience,
          clientId,
          redirectUri,
          state,
          codeVerifier,
          scope,
          expiresAt: Date.now() + 600000,
        });
      const challenge = encode(
          new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(codeVerifier),
            ),
          ),
        ),
        url = endpoint(config.authorization_endpoint);
      url.searchParams.set("response_type", "code");
      url.searchParams.set("client_id", clientId);
      url.searchParams.set("redirect_uri", redirectUri);
      url.searchParams.set("scope", scope);
      url.searchParams.set("state", state);
      url.searchParams.set("aud", audience);
      url.searchParams.set("code_challenge", challenge);
      url.searchParams.set("code_challenge_method", "S256");
      if (input.launch !== undefined)
        url.searchParams.set("launch", cleanText(input.launch, 4096));
      check(request);
      restore(transaction);
      return Object.freeze({ authorizationUrl: url.href, transaction });
    },
    /** Restore only a trusted transaction from your server/session store after navigation. Never accept the verifier/transaction from untrusted callback query data. */
    restore,
    async exchange(
      input: { readonly code: string; readonly state: string },
      request: ClinicalRequest = {},
    ) {
      check(request);
      sweep();
      const tx = pending.get(input.state);
      if (!tx) throw new FhirError("state");
      if (used.size >= 256) throw new FhirError("capacity");
      pending.delete(input.state);
      used.set(input.state, tx.expiresAt);
      const body = new URLSearchParams({
        grant_type: "authorization_code",
        code: cleanText(input.code, 8192),
        redirect_uri: tx.redirectUri,
        code_verifier: tx.codeVerifier,
      });
      return token(body, request);
    },
    refresh(
      input: {
        readonly refreshToken: string;
        readonly scopes?: readonly string[];
      },
      request: ClinicalRequest = {},
    ) {
      const body = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: cleanText(input.refreshToken, 32768),
      });
      if (input.scopes) body.set("scope", scopes(input.scopes));
      return token(body, request);
    },
    async backendToken(
      input: {
        readonly scopes: readonly string[];
        readonly privateKey: CryptoKey;
        readonly kid: string;
        readonly algorithm: "RS384" | "ES384";
      },
      request: ClinicalRequest = {},
    ) {
      const config = await discover(request);
      if (
        !config.token_endpoint_auth_methods_supported?.includes(
          "private_key_jwt",
        ) ||
        !config.token_endpoint_auth_signing_alg_values_supported?.includes(
          input.algorithm,
        )
      )
        throw new FhirError("unsupported");
      return token(
        new URLSearchParams({
          grant_type: "client_credentials",
          scope: scopes(input.scopes),
        }),
        request,
        {
          type: "private-key-jwt",
          createAssertion: (audience) =>
            createSmartAssertion({
              ...input,
              clientId,
              tokenEndpoint: audience,
              allowHttpLoopback: options.allowHttpLoopback,
            }),
        },
      );
    },
    close() {
      closed = true;
      pending.clear();
      used.clear();
      http.close();
    },
  });
}
export type SmartClient = ReturnType<typeof createSmartClient>;
export interface SmartTokenProviderOptions {
  /** Bind this callback to one host-approved account/tenant/scope/key set. Refresh-token rotation/persistence stays inside the host callback. */
  readonly obtain: (
    signal: AbortSignal,
  ) => Promise<{ readonly data: SmartToken; readonly receivedAt: number }>;
  readonly timeoutMs?: number;
}
/** In-memory demand-only access-token cache. One in-flight renewal shared by readers; no interval/polling, disk storage or 401 replay.
 * Caller abort detaches only that waiter. invalidate/close abort the owned renewal and prevent a late result restoring stale credentials.
 */
export function createSmartTokenProvider(options: SmartTokenProviderOptions) {
  options = { ...options };
  if (typeof options.obtain !== "function") throw new FhirError("input");
  const timeout = boundedInteger(options.timeoutMs ?? 15000, 100, 120000);
  let closed = false,
    cache: { token: string; until: number } | undefined,
    flight:
      { controller: AbortController; promise: Promise<string> } | undefined;
  function invalidate() {
    cache = undefined;
    const old = flight;
    flight = undefined;
    old?.controller.abort(new FhirError("aborted"));
  }
  return Object.freeze({
    getAccessToken(signal?: AbortSignal): Promise<string> {
      if (closed) return Promise.reject(new FhirError("closed"));
      if (signal?.aborted) return Promise.reject(new FhirError("aborted"));
      if (cache && cache.until > Date.now())
        return Promise.resolve(cache.token);
      if (!flight) {
        const controller = new AbortController(),
          record = {
            controller,
            promise: undefined as unknown as Promise<string>,
          };
        flight = record;
        const timer = setTimeout(
          () => controller.abort(new FhirError("deadline")),
          timeout,
        );
        record.promise = clinicalAbortable(
          Promise.resolve().then(() => options.obtain(controller.signal)),
          controller.signal,
        )
          .then((r) => {
            if (!r || !r.data || typeof r.data.token_type !== "string")
              throw new FhirError("protocol");
            const value = cleanText(r.data.access_token, 32768);
            if (
              /\s/.test(value) ||
              r.data.token_type.toLowerCase() !== "bearer" ||
              !Number.isSafeInteger(r.receivedAt)
            )
              throw new FhirError("protocol");
            if (r.data.expires_in !== undefined) {
              const ttl = boundedInteger(r.data.expires_in, 0, 31536000) * 1000;
              if (flight === record && !closed && !controller.signal.aborted)
                cache = {
                  token: value,
                  until: r.receivedAt + ttl - Math.min(30000, ttl / 10),
                };
            }
            return value;
          })
          .finally(() => {
            clearTimeout(timer);
            if (flight === record) flight = undefined;
          });
      }
      if (!signal) return flight.promise;
      const signalController = new AbortController(),
        abort = () => signalController.abort(new FhirError("aborted"));
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) abort();
      return clinicalAbortable(flight.promise, signalController.signal).finally(
        () => signal.removeEventListener("abort", abort),
      );
    },
    invalidate,
    close() {
      closed = true;
      invalidate();
    },
  });
}
