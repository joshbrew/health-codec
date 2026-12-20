// src/integrations/ultrahuman/cloud/client.ts
import { CloudError, parseCloudJson } from "./helpers.js";
var ultrahumanOrigin = "https://partner.ultrahuman.com";
var ultrahumanOAuthScopes = Object.freeze(["profile", "ring_data", "cgm_data"]);
var ultrahumanHomeMetrics = Object.freeze([
  "hcho",
  "co",
  "co2",
  "pm1",
  "pm10",
  "pm25",
  "voc",
  "temp",
  "humidity",
  "noise",
  "mic",
  "uva",
  "uvb",
  "uvc",
  "red",
  "green",
  "blue",
  "ir",
  "aqi"
]);
function uhObject(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
}
function uhText(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x20\x7f]/.test(v))
    throw new CloudError("invalid-input");
  return v;
}
function uhInteger(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new CloudError("invalid-input");
  return v;
}
function ultrahumanDate(v) {
  const s = uhText(v, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s + "T00:00:00Z")) || (/* @__PURE__ */ new Date(s + "T00:00:00Z")).toISOString().slice(0, 10) !== s)
    throw new CloudError("invalid-input");
  return s;
}
function exactKeys(input, keys) {
  if (!input || typeof input !== "object" || Array.isArray(input) || Object.keys(input).some((k) => !keys.includes(k)))
    throw new CloudError("invalid-input");
}
function epochs(input, q, required = true) {
  if (input.start_epoch === void 0 && input.end_epoch === void 0) {
    if (required) throw new CloudError("invalid-input");
    return;
  }
  const a = uhInteger(input.start_epoch), b = uhInteger(input.end_epoch);
  if (b <= a || b - a > 7 * 86400) throw new CloudError("invalid-input");
  q.set("start_epoch", String(a));
  q.set("end_epoch", String(b));
}
function dayQuery(input) {
  exactKeys(input, ["date", "start_epoch", "end_epoch"]);
  const q = new URLSearchParams();
  if (input.date !== void 0) {
    if (input.start_epoch !== void 0 || input.end_epoch !== void 0)
      throw new CloudError("invalid-input");
    q.set("date", ultrahumanDate(input.date));
  } else epochs(input, q);
  return q;
}
function envelope(raw) {
  const v = uhObject(raw);
  if (v.error !== null && v.error !== void 0 || v.status !== void 0 && v.status !== 200)
    throw new CloudError("provider-error");
  if (!Object.hasOwn(v, "data")) throw new CloudError("protocol");
  return v;
}
function createUltrahumanPersonalClient(options) {
  if (typeof options.request !== "function") throw new CloudError("invalid-input");
  const headers = Object.freeze({ authorization: uhText(options.token, 32768), accept: "application/json" });
  const email = options.targetEmail === void 0 ? void 0 : uhText(options.targetEmail, 320);
  if (email !== void 0 && !/^[^@]+@[^@]+\.[^@]+$/.test(email)) throw new CloudError("invalid-input");
  const read = async (path, q) => {
    if (email !== void 0) q.set("email", email);
    return envelope(
      (await options.request({
        url: ultrahumanOrigin + "/api/v1/partner/" + path + (q.size ? "?" + q : ""),
        headers,
        numericMode: "lossless-integers"
      })).data
    );
  };
  return Object.freeze({
    /** Full native ring/CGM metrics, grouped upstream by local calendar date. */
    async daily(input) {
      const raw = await read("daily_metrics", dayQuery(input)), metrics = uhObject(uhObject(raw.data).metrics);
      for (const [date, rows] of Object.entries(metrics)) {
        ultrahumanDate(date);
        if (!Array.isArray(rows)) throw new CloudError("protocol");
        for (const row of rows) {
          const m = uhObject(row);
          uhText(m.type);
          uhObject(m.object);
        }
      }
      return raw;
    },
    /** Home environmental fields have their own device timezone, units and native sampling, not physiological channels. */
    async home(input) {
      exactKeys(input, ["mac_address", "metrics", "start_date", "start_epoch", "end_epoch"]);
      const mac = uhText(input.mac_address, 17);
      if (!/^(?:[a-fA-F0-9]{2}:){5}[a-fA-F0-9]{2}$/.test(mac) || !Array.isArray(input.metrics) || !input.metrics.length || new Set(input.metrics).size !== input.metrics.length || input.metrics.some((k) => !ultrahumanHomeMetrics.includes(k)))
        throw new CloudError("invalid-input");
      const q = new URLSearchParams({ mac_address: mac, metrics: input.metrics.join(",") });
      if (input.start_date !== void 0) {
        if (input.start_epoch !== void 0 || input.end_epoch !== void 0)
          throw new CloudError("invalid-input");
        q.set("start_date", ultrahumanDate(input.start_date));
      } else epochs(input, q, false);
      return await read("home_metrics", q);
    },
    /** Recording metadata only. Developer Mode acquisition is started/stopped in the vendor app, not by this read API.
     * download_url is a temporary credential: keep the response in memory; never include it in logs or durable polling records.
     * has_more has no documented cursor/offset. Use explicit time-window reconciliation; a saturated interval cannot be declared complete.
     */
    async ppgRecordings(input = {}) {
      exactKeys(input, ["status", "start_epoch", "end_epoch", "limit"]);
      const q = new URLSearchParams();
      if (input.status !== void 0) {
        if (!["all", "completed", "recording"].includes(input.status)) throw new CloudError("invalid-input");
        q.set("status", input.status);
      }
      if (input.limit !== void 0) q.set("limit", String(uhInteger(input.limit, 1, 50)));
      epochs(input, q, false);
      return await read("ppg_recordings", q);
    },
    async bloodReports(input) {
      exactKeys(input, ["start_date", "end_date", "type"]);
      const start = ultrahumanDate(input.start_date), end = ultrahumanDate(input.end_date), span = Date.parse(end) - Date.parse(start);
      if (span < 0 || span > 365 * 864e5) throw new CloudError("invalid-input");
      if (input.type !== void 0 && !["all", "purchased", "external"].includes(input.type))
        throw new CloudError("invalid-input");
      return await read(
        "blood_test_reports",
        new URLSearchParams({
          start_date: start,
          end_date: end,
          ...input.type ? { type: input.type } : {}
        })
      );
    },
    async bloodReport(reportId) {
      const id = typeof reportId === "number" ? String(uhInteger(reportId, 1)) : uhText(reportId, 32);
      if (!/^[1-9][0-9]{0,31}$/.test(id)) throw new CloudError("invalid-input");
      const raw = await read("blood_test_report_details", new URLSearchParams({ report_id: id }));
      if (String(uhObject(raw.data).report_id) !== id) throw new CloudError("protocol");
      return raw;
    }
  });
}
function createUltrahumanOAuthClient(options) {
  if (typeof options.request !== "function" || !Array.isArray(options.scopes) || !options.scopes.length || new Set(options.scopes).size !== options.scopes.length || options.scopes.some((s) => !ultrahumanOAuthScopes.includes(s)))
    throw new CloudError("invalid-input");
  const token = uhText(options.accessToken, 32768), scopes = new Set(options.scopes);
  const get = async (path, q = "") => uhObject(
    (await options.request({
      url: ultrahumanOrigin + "/api/partners/v1/user_data/" + path + q,
      headers: { authorization: "Bearer " + token, accept: "application/json" },
      numericMode: "lossless-integers"
    })).data
  );
  return Object.freeze({
    metrics(input) {
      exactKeys(input, ["date"]);
      if (!scopes.has("ring_data") && !scopes.has("cgm_data")) throw new CloudError("forbidden");
      return get("metrics", "?" + new URLSearchParams({ date: ultrahumanDate(input.date) }));
    },
    userInfo() {
      if (!scopes.has("profile")) throw new CloudError("forbidden");
      return get("user_info");
    }
  });
}
function selectUltrahumanMetrics(raw, types) {
  if (!Array.isArray(types) || !types.length || new Set(types).size !== types.length)
    throw new CloudError("invalid-input");
  const selected = new Set(types), days = /* @__PURE__ */ Object.create(null);
  for (const [date, rows] of Object.entries(raw.data.metrics))
    days[date] = rows.filter((r) => selected.has(r.type));
  return { types: Object.freeze([...types]), days };
}
function parseScopes(value, fallback = []) {
  const s = typeof value === "string" ? value.split(/\s+/).filter(Boolean) : value === void 0 ? [...fallback] : [];
  if (!s.length || s.some((x) => !ultrahumanOAuthScopes.includes(x)))
    throw new CloudError("forbidden");
  return [...new Set(s)];
}
function ultrahumanAuthorizationUrl(input) {
  const redirect = new URL(input.redirectUri);
  if (redirect.username || redirect.password || redirect.hash || redirect.protocol !== "https:" && !(redirect.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(redirect.hostname)))
    throw new CloudError("invalid-input");
  return "https://auth.ultrahuman.com/authorise?" + new URLSearchParams({
    response_type: "code",
    client_id: uhText(input.clientId),
    redirect_uri: redirect.href,
    state: uhText(input.state, 256),
    scope: parseScopes(input.scopes.join(" ")).join(" ")
  });
}
function createUltrahumanOAuth(options) {
  const id = uhText(options.clientId), secret = uhText(options.clientSecret, 16384);
  if (typeof options.request !== "function") throw new CloudError("invalid-input");
  const post = async (path, fields, empty = false) => options.request({
    url: ultrahumanOrigin + "/api/partners/oauth/" + path,
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams({ client_id: id, client_secret: secret, ...fields }).toString(),
    allowEmptyResponse: empty
  });
  const token = async (fields, fallback = []) => {
    const raw = uhObject((await post("token", fields)).data);
    if (raw.error) throw new CloudError("reauthorization-required");
    if (raw.token_type !== "Bearer" && raw.token_type !== "bearer") throw new CloudError("protocol");
    return {
      accessToken: uhText(raw.access_token, 32768),
      refreshToken: uhText(raw.refresh_token, 32768),
      expiresInSeconds: uhInteger(raw.expires_in, 1),
      scopes: parseScopes(raw.scope, fallback),
      ...raw.created_at === void 0 ? {} : { createdAtSeconds: uhInteger(raw.created_at) }
    };
  };
  return Object.freeze({
    /** Confidential code exchange only. Caller validates state and the original redirect before invoking. No undocumented PKCE downgrade/retry. */
    exchange(input) {
      ultrahumanAuthorizationUrl({
        clientId: id,
        redirectUri: input.redirectUri,
        state: "validate",
        scopes: ["profile"]
      });
      return token({
        grant_type: "authorization_code",
        code: uhText(input.code, 4096),
        redirect_uri: input.redirectUri
      });
    },
    /** Rotation is mandatory: persist the returned refresh token before further reads. Never retry a token already consumed by a failed persistence step. */
    refresh(input) {
      return token(
        { grant_type: "refresh_token", refresh_token: uhText(input.refreshToken, 32768) },
        parseScopes(input.scopes.join(" "))
      );
    },
    async revoke(tokenValue) {
      await post("revoke", { token: uhText(tokenValue, 32768) }, true);
    }
  });
}
async function* readUltrahumanPpg(input, options = {}) {
  const max = uhInteger(options.maxBytes ?? 64 * 1024 * 1024, 1, 1024 * 1024 * 1024), lineMax = uhInteger(options.maxLineBytes ?? 1024 * 1024, 1, 8 * 1024 * 1024), sampleMax = uhInteger(options.maxSamplesPerLine ?? 131072, 1, 1048576);
  let total = 0, lineBytes = 0, text = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const parse = (line) => {
    const raw = uhObject(parseCloudJson(line, "lossless-integers"));
    uhInteger(raw.ts);
    if (!Array.isArray(raw.samples) || raw.samples.length > sampleMax || raw.samples.some((x) => typeof x !== "number" || !Number.isFinite(x)))
      throw new CloudError("protocol");
    return { raw, text: line };
  };
  for await (const chunk of input) {
    if (options.signal?.aborted) throw new CloudError("closed");
    if (!(chunk instanceof Uint8Array) || (total += chunk.byteLength) > max) throw new CloudError("capacity");
    for (let at = 0; at < chunk.length; ) {
      if (options.signal?.aborted) throw new CloudError("closed");
      const newline = chunk.indexOf(10, at), end = newline < 0 ? chunk.length : newline;
      if ((lineBytes += end - at) > lineMax) throw new CloudError("capacity");
      text += decoder.decode(chunk.subarray(at, end), { stream: true });
      if (newline < 0) break;
      text += decoder.decode();
      if (text.endsWith("\r")) text = text.slice(0, -1);
      if (text.trim()) yield parse(text);
      text = "";
      lineBytes = 0;
      at = newline + 1;
    }
  }
  if (options.signal?.aborted) throw new CloudError("closed");
  text += decoder.decode();
  if (text.endsWith("\r")) text = text.slice(0, -1);
  if (text.trim()) yield parse(text);
}
function createUltrahumanPpgDownloader(options) {
  const origins = options.allowedOrigins.map((value) => {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.href !== u.origin + "/" || u.username || u.password)
      throw new CloudError("invalid-input");
    return u.origin;
  });
  if (!origins.length || typeof options.requestBytes !== "function" || typeof options.authorize !== "function")
    throw new CloudError("invalid-input");
  const max = uhInteger(options.maxResponseBytes ?? 64 * 1024 * 1024, 1, 256 * 1024 * 1024);
  return Object.freeze({
    async download(record) {
      const sessionId = uhText(record.session_id, 128), u = new URL(uhText(record.download_url, 16384)), expires = Date.parse(uhText(record.download_expires_at));
      if (record.status !== "completed" || u.protocol !== "https:" || u.username || u.password || u.hash || !origins.includes(u.origin) || !Number.isFinite(expires) || expires <= (options.now?.() ?? Date.now()))
        throw new CloudError("forbidden");
      await options.authorize({ sessionId, url: u.href });
      const result = await options.requestBytes({ url: u.href, maxResponseBytes: max });
      if (!(result.bytes instanceof Uint8Array) || result.bytes.length > max)
        throw new CloudError("capacity");
      await options.authorize({ sessionId, url: u.href });
      return { bytes: result.bytes.slice(), contentType: result.contentType };
    }
  });
}

// src/integrations/ultrahuman/cloud/provider.ts
import { CloudError as CloudError2 } from "./helpers.js";
var day = 864e5;
var shift = (date, days) => new Date(Date.parse(date + "T00:00:00Z") + days * day).toISOString().slice(0, 10);
function ultrahumanCalendarDate(timeZone, nowMs) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(uhInteger(nowMs));
  return ultrahumanDate(
    ["year", "month", "day"].map((k) => parts.find((p) => p.type === k).value).join("-")
  );
}
function createUltrahumanProvider(options) {
  const id = uhText(options.id ?? "ultrahuman", 128), mode = options.authentication?.kind, overlap = uhInteger(options.overlapDays ?? 7, 1, 90), interval = uhInteger(options.minimumSyncIntervalMs ?? 9e5, 6e4, 7 * day), maxDays = uhInteger(options.maxDaysPerCycle ?? 3660, 1, 36600);
  if (!["personal-token", "oauth2"].includes(mode) || typeof options.verifyIdentity !== "function" || typeof options.calendarDate !== "function" || !/^[a-zA-Z0-9][a-zA-Z0-9._:@-]*$/.test(id))
    throw new CloudError2("invalid-input");
  const floor = options.historyStartDate === void 0 ? void 0 : ultrahumanDate(options.historyStartDate);
  const auth = { ...options.authentication };
  if (auth.kind === "oauth2") auth.scopes = Object.freeze([...auth.scopes]);
  const client = (ctx) => mode === "personal-token" ? createUltrahumanPersonalClient({
    request: ctx.request,
    token: ctx.credential.accessToken,
    targetEmail: auth.kind === "personal-token" ? auth.targetEmail : void 0
  }) : createUltrahumanOAuthClient({
    request: ctx.request,
    accessToken: ctx.credential.accessToken,
    scopes: ctx.credential.scopes
  });
  const validate = (ctx) => {
    if (ctx.credential.kind !== mode) throw new CloudError2("forbidden");
    return uhText(ctx.target.providerUserId, 256);
  };
  const provider = {
    id,
    environment: "production",
    origins: [ultrahumanOrigin],
    authKinds: [mode],
    metrics: {
      daily: {
        scopes: [],
        ...mode === "oauth2" ? { anyScopes: ["ring_data", "cgm_data"] } : {},
        minIntervalMs: interval
      }
    },
    // Conservative host budgets; the public daily endpoint does not publish a quota. The PPG page separately documents 200/minute.
    rate: {
      app: [{ limit: 60, windowMs: 6e4 }],
      account: [{ limit: 30, windowMs: 6e4 }],
      minRequestSpacingMs: 1e3
    },
    maxConcurrency: 2,
    async verify(ctx) {
      if (ctx.credential.kind !== mode) throw new CloudError2("forbidden");
      const subject = uhText(await options.verifyIdentity(ctx), 256);
      if (ctx.target.providerUserId !== void 0 && subject !== ctx.target.providerUserId)
        throw new CloudError2("forbidden");
      const date = ultrahumanDate(options.calendarDate(ctx)), c = client(ctx);
      if ("daily" in c) await c.daily({ date });
      else await c.metrics({ date });
      return { providerUserId: subject, scopes: mode === "personal-token" ? [] : [...ctx.credential.scopes] };
    },
    async fetchPage(ctx) {
      if (ctx.metric !== "daily") throw new CloudError2("invalid-input");
      const subject = validate(ctx), today = ultrahumanDate(options.calendarDate(ctx)), min = floor ?? shift(today, -overlap + 1);
      if (min > today) throw new CloudError2("invalid-input");
      let cursor;
      if (ctx.cursor === null)
        cursor = { v: 1, subject, mode, floor: min, next: min, end: today, done: false };
      else {
        const c2 = ctx.cursor;
        if (!c2 || c2.v !== 1 || c2.subject !== subject || c2.mode !== mode || typeof c2.done !== "boolean")
          throw new CloudError2("invalid-input");
        for (const d of [c2.floor, c2.next, c2.end]) ultrahumanDate(d);
        if (floor !== void 0 && c2.floor !== floor || c2.end > today || c2.next < c2.floor || !c2.done && c2.next > c2.end || c2.done && c2.next !== shift(c2.end, 1))
          throw new CloudError2("invalid-input");
        cursor = { ...c2 };
        if (cursor.done) {
          const from = shift(cursor.end, -overlap + 1);
          cursor = { ...cursor, next: from < cursor.floor ? cursor.floor : from, end: today, done: false };
        }
      }
      if ((Date.parse(cursor.end) - Date.parse(cursor.next)) / day + 1 > maxDays)
        throw new CloudError2("capacity");
      const c = client(ctx), raw = "daily" in c ? await c.daily({ date: cursor.next }) : await c.metrics({ date: cursor.next });
      const revision = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(raw)))),
        (x) => x.toString(16).padStart(2, "0")
      ).join("");
      const record = {
        id: cursor.next,
        revision,
        data: {
          calendarDate: cursor.next,
          clock: "upstream-user-latest-timezone",
          raw
        }
      };
      cursor.next = shift(cursor.next, 1);
      cursor.done = cursor.next > cursor.end;
      return { records: [record], cursor, hasMore: !cursor.done };
    }
  };
  if (auth.kind === "oauth2") {
    provider.oauth = {
      authorizationUrl: "https://auth.ultrahuman.com/authorise",
      clientId: uhText(auth.clientId),
      redirectUri: auth.redirectUri,
      scopes: auth.scopes,
      pkce: {
        unsupportedReason: "Published Ultrahuman confidential OAuth contract has no PKCE parameters; live PKCE support is unverified."
      }
    };
    const credential = (ctx, v) => {
      const expiresAtMs = ctx.nowMs + v.expiresInSeconds * 1e3;
      if (!Number.isSafeInteger(expiresAtMs)) throw new CloudError2("protocol");
      return {
        kind: "oauth2",
        accessToken: v.accessToken,
        refreshToken: v.refreshToken,
        scopes: v.scopes,
        expiresAtMs
      };
    };
    provider.exchangeCode = async (ctx) => {
      if (ctx.redirectUri !== auth.redirectUri) throw new CloudError2("forbidden");
      const token = await createUltrahumanOAuth({
        request: ctx.request,
        clientId: auth.clientId,
        clientSecret: auth.clientSecret
      }).exchange({ code: ctx.code, redirectUri: ctx.redirectUri });
      if (token.scopes.some((s) => !ctx.requestedScopes.includes(s))) throw new CloudError2("forbidden");
      return credential(ctx, token);
    };
    provider.refresh = async (ctx) => {
      validate(ctx);
      if (!ctx.credential.refreshToken) throw new CloudError2("reauthorization-required");
      const token = await createUltrahumanOAuth({
        request: ctx.request,
        clientId: auth.clientId,
        clientSecret: auth.clientSecret
      }).refresh({
        refreshToken: ctx.credential.refreshToken,
        scopes: ctx.credential.scopes
      });
      if (token.scopes.some((s) => !ctx.credential.scopes.includes(s))) throw new CloudError2("forbidden");
      return credential(ctx, token);
    };
  }
  return Object.freeze(provider);
}
export {
  createUltrahumanOAuth,
  createUltrahumanOAuthClient,
  createUltrahumanPersonalClient,
  createUltrahumanPpgDownloader,
  createUltrahumanProvider,
  readUltrahumanPpg,
  selectUltrahumanMetrics,
  uhInteger,
  uhObject,
  uhText,
  ultrahumanAuthorizationUrl,
  ultrahumanCalendarDate,
  ultrahumanDate,
  ultrahumanHomeMetrics,
  ultrahumanOAuthScopes,
  ultrahumanOrigin
};
