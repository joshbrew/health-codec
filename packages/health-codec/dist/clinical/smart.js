// src/integrations/fhir/http.ts
var FhirError = class extends Error {
  constructor(code, status, outcome) {
    super(`Clinical API ${code}`);
    this.code = code;
    this.status = status;
    this.outcome = outcome;
    this.name = "FhirError";
  }
  code;
  status;
  outcome;
};
function boundedInteger(value, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new FhirError("input");
  return value;
}
function cleanText(value, max = 4096) {
  if (typeof value !== "string" || !value.length || value.length > max || /[\x00-\x1f\x7f]/.test(value))
    throw new FhirError("input");
  return value;
}
function clinicalUrl(input, allowHttpLoopback = false) {
  cleanText(input, 16384);
  if (/\s/.test(input)) throw new FhirError("input");
  let url;
  try {
    url = new URL(input);
  } catch {
    throw new FhirError("input");
  }
  if (url.username || url.password || url.hash || url.protocol !== "https:" && !(allowHttpLoopback && url.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(url.hostname)))
    throw new FhirError("origin");
  return url;
}
function jsonObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new FhirError("protocol");
  return value;
}
function boundedJson(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new FhirError("protocol");
  }
  let nodes = 0;
  const visit = (v, depth) => {
    if (++nodes > 1e5 || depth > 64) throw new FhirError("capacity");
    if (v && typeof v === "object") {
      for (const key of Object.keys(v))
        visit(v[key], depth + 1);
    }
  };
  visit(value, 0);
  return jsonObject(value);
}
function clinicalAbortable(promise, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      signal.removeEventListener("abort", abort);
      reject(signal.reason);
    };
    if (signal.aborted) {
      void promise.catch(() => {
      });
      abort();
      return;
    }
    signal.addEventListener("abort", abort, { once: true });
    promise.then(
      (v) => {
        signal.removeEventListener("abort", abort);
        resolve(v);
      },
      (e) => {
        signal.removeEventListener("abort", abort);
        reject(e);
      }
    );
  });
}
function clinicalHttp(options = {}) {
  const fetcher = options.fetch ?? globalThis.fetch, timeout = boundedInteger(options.timeoutMs ?? 15e3, 100, 12e4), budget = boundedInteger(options.maxResponseBytes ?? 1048576, 1024, 8388608), life = new AbortController(), maxActive = boundedInteger(options.maxConcurrentRequests ?? 4, 1, 32);
  let active = 0;
  if (typeof fetcher !== "function") throw new FhirError("input");
  return Object.freeze({
    async request(url, init = {}, request = {}, authorize, prepare) {
      if (life.signal.aborted) throw new FhirError("closed");
      if (!request || typeof request !== "object" || request.signal !== void 0 && !(request.signal instanceof AbortSignal))
        throw new FhirError("input");
      if (active >= maxActive) throw new FhirError("capacity");
      active++;
      const controller = new AbortController(), abort = () => controller.abort(new FhirError("aborted")), close = () => controller.abort(new FhirError("closed"));
      request.signal?.addEventListener("abort", abort, { once: true });
      life.signal.addEventListener("abort", close, { once: true });
      if (request.signal?.aborted) abort();
      const timer = setTimeout(
        () => controller.abort(new FhirError("deadline")),
        timeout
      );
      let reader, body;
      try {
        if (controller.signal.aborted) throw controller.signal.reason;
        const prepared = prepare ? await clinicalAbortable(
          Promise.resolve().then(() => prepare(controller.signal)),
          controller.signal
        ) : {};
        const headers = new Headers(init.headers);
        headers.set("accept", "application/fhir+json, application/json");
        if (authorize) {
          const token = cleanText(
            await clinicalAbortable(
              Promise.resolve().then(() => authorize(controller.signal)),
              controller.signal
            ),
            32768
          );
          if (/\s/.test(token)) throw new FhirError("protocol");
          headers.set("authorization", "Bearer " + token);
        }
        const response = await clinicalAbortable(
          Promise.resolve().then(async () => {
            const value = await fetcher(url.href, {
              ...init,
              ...prepared,
              headers,
              signal: controller.signal,
              redirect: "error",
              credentials: "omit",
              cache: "no-store",
              referrerPolicy: "no-referrer"
            });
            if (controller.signal.aborted) {
              void value.body?.cancel().catch(() => {
              });
              throw controller.signal.reason;
            }
            return value;
          }),
          controller.signal
        );
        body = response.body;
        if (response.status >= 300 && response.status < 400)
          throw new FhirError("http", response.status);
        if (response.url && response.url !== url.href)
          throw new FhirError("origin");
        const declared = response.headers.get("content-length");
        if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > budget))
          throw new FhirError("capacity");
        const contentType = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
        if (!["application/fhir+json", "application/json"].includes(contentType))
          throw new FhirError("protocol", response.status);
        reader = response.body?.getReader();
        if (!reader) throw new FhirError("protocol");
        const chunks = [];
        let size = 0;
        while (true) {
          const r = await clinicalAbortable(reader.read(), controller.signal);
          if (r.done) break;
          if (!(r.value instanceof Uint8Array) || size + r.value.length > budget)
            throw new FhirError("capacity");
          chunks.push(r.value);
          size += r.value.length;
        }
        const buffer = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
          buffer.set(chunk, offset);
          offset += chunk.length;
        }
        let rawText;
        try {
          rawText = new TextDecoder("utf-8", { fatal: true }).decode(buffer);
        } catch {
          throw new FhirError("protocol");
        }
        const data = boundedJson(rawText);
        if (!response.ok)
          throw new FhirError(
            "http",
            response.status,
            data.resourceType === "OperationOutcome" ? data : void 0
          );
        return {
          data,
          rawText,
          status: response.status,
          etag: response.headers.get("etag"),
          lastModified: response.headers.get("last-modified")
        };
      } catch (error) {
        if (controller.signal.aborted) throw controller.signal.reason;
        if (error instanceof FhirError) throw error;
        throw new FhirError("protocol");
      } finally {
        active--;
        clearTimeout(timer);
        request.signal?.removeEventListener("abort", abort);
        life.signal.removeEventListener("abort", close);
        if (reader) {
          void reader.cancel().catch(() => {
          });
        } else if (body) {
          void body.cancel().catch(() => {
          });
        }
      }
    },
    close() {
      life.abort();
    }
  });
}

// src/integrations/fhir/smart.ts
var encode = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
var random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
function scopes(values) {
  if (!Array.isArray(values) || !values.length || values.length > 128 || new Set(values).size !== values.length || values.some(
    (s) => typeof s !== "string" || !s.length || s.length > 256 || /[^\x21\x23-\x5b\x5d-\x7e]/.test(s)
  ))
    throw new FhirError("input");
  return values.join(" ");
}
async function createSmartAssertion(options) {
  const clientId = cleanText(options.clientId, 1024), kid = cleanText(options.kid, 256), aud = clinicalUrl(options.tokenEndpoint, options.allowHttpLoopback).href, key = options.privateKey;
  if (!key || key.type !== "private" || !key.usages.includes("sign"))
    throw new FhirError("input");
  let algorithm;
  if (options.algorithm === "RS384") {
    const a = key.algorithm;
    if (a.name !== "RSASSA-PKCS1-v1_5" || a.hash?.name !== "SHA-384" || a.modulusLength < 2048 || a.modulusLength > 8192)
      throw new FhirError("input");
    algorithm = "RSASSA-PKCS1-v1_5";
  } else if (options.algorithm === "ES384") {
    const a = key.algorithm;
    if (a.name !== "ECDSA" || a.namedCurve !== "P-384")
      throw new FhirError("input");
    algorithm = { name: "ECDSA", hash: "SHA-384" };
  } else throw new FhirError("input");
  const now = Math.floor(Date.now() / 1e3), header = { typ: "JWT", alg: options.algorithm, kid }, claims = {
    iss: clientId,
    sub: clientId,
    aud,
    iat: now,
    exp: now + 300,
    jti: random()
  }, text = new TextEncoder(), signing = encode(text.encode(JSON.stringify(header))) + "." + encode(text.encode(JSON.stringify(claims)));
  try {
    const signature = new Uint8Array(
      await crypto.subtle.sign(algorithm, key, text.encode(signing))
    );
    if (options.algorithm === "ES384" && signature.length !== 96)
      throw new FhirError("protocol");
    return signing + "." + encode(signature);
  } catch (error) {
    if (error instanceof FhirError) throw error;
    throw new FhirError("protocol");
  }
}
function createSmartClient(options) {
  options = { ...options };
  const base = clinicalUrl(options.baseUrl, options.allowHttpLoopback), audience = base.href;
  if (base.search) throw new FhirError("input");
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const clientId = cleanText(options.clientId, 1024), http = clinicalHttp({
    ...options,
    maxResponseBytes: Math.min(options.maxResponseBytes ?? 65536, 65536)
  }), approved = /* @__PURE__ */ new Set([base.origin]), pending = /* @__PURE__ */ new Map(), used = /* @__PURE__ */ new Map();
  let closed = false;
  for (const value of options.allowedOAuthOrigins ?? []) {
    const url = clinicalUrl(value, options.allowHttpLoopback);
    if (url.pathname !== "/" || url.search) throw new FhirError("input");
    approved.add(url.origin);
  }
  const auth = options.authentication ? { ...options.authentication } : { type: "none" };
  if (!["none", "secret-basic", "private-key-jwt"].includes(auth.type) || auth.type === "secret-basic" && !cleanText(auth.secret, 8192) || auth.type === "private-key-jwt" && typeof auth.createAssertion !== "function")
    throw new FhirError("input");
  const endpoint = (value) => {
    const url = clinicalUrl(value, options.allowHttpLoopback);
    if (!approved.has(url.origin)) throw new FhirError("origin");
    return url;
  };
  let cached;
  const check = (request = {}) => {
    if (closed) throw new FhirError("closed");
    if (request.signal?.aborted) throw new FhirError("aborted");
  };
  async function discover(request = {}) {
    check(request);
    if (cached) return cached;
    const response = await http.request(
      new URL(".well-known/smart-configuration", base),
      {},
      request
    ), data = jsonObject(response.data);
    endpoint(cleanText(data.token_endpoint));
    if (data.authorization_endpoint !== void 0)
      endpoint(cleanText(data.authorization_endpoint));
    for (const field of [
      "capabilities",
      "scopes_supported",
      "code_challenge_methods_supported",
      "token_endpoint_auth_methods_supported",
      "token_endpoint_auth_signing_alg_values_supported"
    ])
      if (data[field] !== void 0 && (!Array.isArray(data[field]) || data[field].length > 4096 || data[field].some(
        (s) => typeof s !== "string" || s.length > 1024
      )))
        throw new FhirError("protocol");
    for (const value of Object.values(data))
      if (Array.isArray(value)) Object.freeze(value);
    cached = Object.freeze(data);
    return cached;
  }
  async function token(body, request = {}, override) {
    const config = await discover(request), url = endpoint(config.token_endpoint), selected = override ?? auth, headers = new Headers({
      "content-type": "application/x-www-form-urlencoded"
    });
    if (selected.type === "secret-basic") {
      const encodeForm = (v) => new URLSearchParams({ v }).toString().slice(2);
      headers.set(
        "authorization",
        "Basic " + btoa(
          encodeForm(clientId) + ":" + encodeForm(cleanText(selected.secret, 8192))
        )
      );
    } else body.set("client_id", clientId);
    const r = await http.request(
      url,
      { method: "POST", headers },
      request,
      void 0,
      async () => {
        if (selected.type === "private-key-jwt") {
          body.set(
            "client_assertion_type",
            "urn:ietf:params:oauth:client-assertion-type:jwt-bearer"
          );
          body.set(
            "client_assertion",
            cleanText(await selected.createAssertion(url.href), 32768)
          );
        }
        return { body };
      }
    );
    const data = r.data;
    if (typeof data.access_token !== "string" || !data.access_token.length || data.access_token.length > 32768 || typeof data.token_type !== "string" || data.token_type.toLowerCase() !== "bearer")
      throw new FhirError("protocol");
    if (data.expires_in !== void 0)
      boundedInteger(data.expires_in, 0, 31536e3);
    for (const key of [
      "refresh_token",
      "scope",
      "patient",
      "encounter",
      "fhirUser",
      "id_token"
    ])
      if (data[key] !== void 0 && typeof data[key] !== "string")
        throw new FhirError("protocol");
    return Object.freeze({
      data,
      raw: data,
      receivedAt: Date.now()
    });
  }
  const sweep = () => {
    for (const [state, tx] of pending)
      if (tx.expiresAt <= Date.now()) pending.delete(state);
    for (const [state, expiry] of used)
      if (expiry <= Date.now()) used.delete(state);
  };
  function restore(tx) {
    check();
    sweep();
    if (pending.size >= 8 && !pending.has(tx?.state) || used.size >= 256)
      throw new FhirError("capacity");
    if (!tx || tx.baseUrl !== audience || tx.clientId !== clientId || !Number.isSafeInteger(tx.expiresAt) || tx.expiresAt <= Date.now() || tx.expiresAt > Date.now() + 6e5 || !/^[A-Za-z0-9_-]{43}$/.test(tx.state) || !/^[A-Za-z0-9._~-]{43,128}$/.test(tx.codeVerifier) || used.has(tx.state))
      throw new FhirError("state");
    clinicalUrl(tx.redirectUri, options.allowHttpLoopback);
    scopes(tx.scope.split(" "));
    if (pending.has(tx.state)) throw new FhirError("state");
    pending.set(tx.state, Object.freeze({ ...tx }));
  }
  return Object.freeze({
    discover,
    async begin(input, request = {}) {
      const config = await discover(request);
      if (!config.authorization_endpoint || config.code_challenge_methods_supported && !config.code_challenge_methods_supported.includes("S256"))
        throw new FhirError("unsupported");
      const redirectUri = clinicalUrl(
        input.redirectUri,
        options.allowHttpLoopback
      ).href, state = random(), codeVerifier = random(), scope = scopes(input.scopes), transaction = Object.freeze({
        baseUrl: audience,
        clientId,
        redirectUri,
        state,
        codeVerifier,
        scope,
        expiresAt: Date.now() + 6e5
      });
      const challenge = encode(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(codeVerifier)
          )
        )
      ), url = endpoint(config.authorization_endpoint);
      url.searchParams.set("response_type", "code");
      url.searchParams.set("client_id", clientId);
      url.searchParams.set("redirect_uri", redirectUri);
      url.searchParams.set("scope", scope);
      url.searchParams.set("state", state);
      url.searchParams.set("aud", audience);
      url.searchParams.set("code_challenge", challenge);
      url.searchParams.set("code_challenge_method", "S256");
      if (input.launch !== void 0)
        url.searchParams.set("launch", cleanText(input.launch, 4096));
      check(request);
      restore(transaction);
      return Object.freeze({ authorizationUrl: url.href, transaction });
    },
    /** Restore only a trusted transaction from your server/session store after navigation. Never accept the verifier/transaction from untrusted callback query data. */
    restore,
    async exchange(input, request = {}) {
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
        code_verifier: tx.codeVerifier
      });
      return token(body, request);
    },
    refresh(input, request = {}) {
      const body = new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: cleanText(input.refreshToken, 32768)
      });
      if (input.scopes) body.set("scope", scopes(input.scopes));
      return token(body, request);
    },
    async backendToken(input, request = {}) {
      const config = await discover(request);
      if (!config.token_endpoint_auth_methods_supported?.includes(
        "private_key_jwt"
      ) || !config.token_endpoint_auth_signing_alg_values_supported?.includes(
        input.algorithm
      ))
        throw new FhirError("unsupported");
      return token(
        new URLSearchParams({
          grant_type: "client_credentials",
          scope: scopes(input.scopes)
        }),
        request,
        {
          type: "private-key-jwt",
          createAssertion: (audience2) => createSmartAssertion({
            ...input,
            clientId,
            tokenEndpoint: audience2,
            allowHttpLoopback: options.allowHttpLoopback
          })
        }
      );
    },
    close() {
      closed = true;
      pending.clear();
      used.clear();
      http.close();
    }
  });
}
function createSmartTokenProvider(options) {
  options = { ...options };
  if (typeof options.obtain !== "function") throw new FhirError("input");
  const timeout = boundedInteger(options.timeoutMs ?? 15e3, 100, 12e4);
  let closed = false, cache, flight;
  function invalidate() {
    cache = void 0;
    const old = flight;
    flight = void 0;
    old?.controller.abort(new FhirError("aborted"));
  }
  return Object.freeze({
    getAccessToken(signal) {
      if (closed) return Promise.reject(new FhirError("closed"));
      if (signal?.aborted) return Promise.reject(new FhirError("aborted"));
      if (cache && cache.until > Date.now())
        return Promise.resolve(cache.token);
      if (!flight) {
        const controller = new AbortController(), record = {
          controller,
          promise: void 0
        };
        flight = record;
        const timer = setTimeout(
          () => controller.abort(new FhirError("deadline")),
          timeout
        );
        record.promise = clinicalAbortable(
          Promise.resolve().then(() => options.obtain(controller.signal)),
          controller.signal
        ).then((r) => {
          if (!r || !r.data || typeof r.data.token_type !== "string")
            throw new FhirError("protocol");
          const value = cleanText(r.data.access_token, 32768);
          if (/\s/.test(value) || r.data.token_type.toLowerCase() !== "bearer" || !Number.isSafeInteger(r.receivedAt))
            throw new FhirError("protocol");
          if (r.data.expires_in !== void 0) {
            const ttl = boundedInteger(r.data.expires_in, 0, 31536e3) * 1e3;
            if (flight === record && !closed && !controller.signal.aborted)
              cache = {
                token: value,
                until: r.receivedAt + ttl - Math.min(3e4, ttl / 10)
              };
          }
          return value;
        }).finally(() => {
          clearTimeout(timer);
          if (flight === record) flight = void 0;
        });
      }
      if (!signal) return flight.promise;
      const signalController = new AbortController(), abort = () => signalController.abort(new FhirError("aborted"));
      signal.addEventListener("abort", abort, { once: true });
      if (signal.aborted) abort();
      return clinicalAbortable(flight.promise, signalController.signal).finally(
        () => signal.removeEventListener("abort", abort)
      );
    },
    invalidate,
    close() {
      closed = true;
      invalidate();
    }
  });
}
export {
  FhirError,
  createSmartAssertion,
  createSmartClient,
  createSmartTokenProvider
};
