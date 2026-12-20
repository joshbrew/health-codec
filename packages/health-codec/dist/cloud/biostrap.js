// src/integrations/biostrap/cloud/biostrap.ts
import { CloudError as CloudError2 } from "./helpers.js";

// src/integrations/biostrap/cloud/biostrap-data.ts
import { CloudError } from "./helpers.js";
var biostrapRedactedKeys = Object.freeze(["access_token", "refresh_token", "client_secret", "authorization", "api_key", "apikey", "password", "repeat_password", "token", "sdk_token", "sdk_key", "activation_code", "invite_link", "invitation_link"]);
function sanitizeBiostrapData(v, depth = 0) {
  if (depth > 32) throw new CloudError("capacity");
  if (Array.isArray(v)) return v.map((x) => sanitizeBiostrapData(x, depth + 1));
  if (v && typeof v === "object") {
    const out = /* @__PURE__ */ Object.create(null);
    for (const [k, x] of Object.entries(v)) if (!biostrapRedactedKeys.includes(k.toLowerCase())) out[k] = sanitizeBiostrapData(x, depth + 1);
    return out;
  }
  if (typeof v === "string" && /^https?:\/\//i.test(v)) {
    try {
      const u = new URL(v);
      let changed = !!(u.username || u.password);
      u.username = "";
      u.password = "";
      for (const k of [...u.searchParams.keys()]) if (biostrapRedactedKeys.includes(k.toLowerCase()) || /signature|credential|security-token|^sig$/i.test(k)) {
        u.searchParams.delete(k);
        changed = true;
      }
      return changed ? u.href : v;
    } catch {
    }
  }
  return v;
}

// src/integrations/biostrap/cloud/biostrap-routes.ts
var biostrapReads = Object.freeze({
  "getActivities": {
    "path": "/v1/activities",
    "organization": false,
    "retired": false,
    "parameters": {
      "last-timestamp": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "required": true,
        "maximum": 50
      }
    }
  },
  "getBiometrics": {
    "path": "/v1/biometrics",
    "organization": false,
    "retired": false,
    "parameters": {
      "last-timestamp": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "required": true,
        "maximum": 50
      }
    }
  },
  "getCalorieDetails": {
    "path": "/v1/calorie/details",
    "organization": false,
    "retired": false,
    "parameters": {
      "user_timezone_offset_in_mins": {
        "location": "query",
        "type": "integer",
        "required": false
      },
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "granularity": {
        "location": "query",
        "type": "string",
        "required": true,
        "values": [
          "day",
          "week",
          "month",
          "year"
        ]
      }
    }
  },
  "getUserDeviceInfo": {
    "path": "/v1/device-info",
    "organization": false,
    "retired": false,
    "parameters": {}
  },
  "getInsights": {
    "path": "/v1/insights",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getMonitoringInfo": {
    "path": "/v1/monitoring",
    "organization": false,
    "retired": false,
    "parameters": {}
  },
  "getDeviceSubscriptions": {
    "path": "/v1/organizations/device-subscriptions/all",
    "organization": true,
    "retired": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1,
        "maximum": 100
      },
      "status": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "preorder",
          "pending",
          "active",
          "cancelled",
          "payment_failed",
          "expired",
          "removed",
          "revoked"
        ]
      }
    }
  },
  "getDeviceSubscription": {
    "path": "/v1/organizations/device-subscriptions/subscription/{lookupID}",
    "organization": true,
    "retired": false,
    "parameters": {
      "lookupID": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "client_subscription_id": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "subscription_purchaser_email": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getDataDownloadJobStatus": {
    "path": "/v1/organizations/job-status",
    "organization": true,
    "retired": false,
    "parameters": {
      "job_id": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getOrganizationUsers": {
    "path": "/v1/organizations/users",
    "organization": true,
    "retired": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": true,
        "minimum": 1
      },
      "items_per_page": {
        "location": "query",
        "type": "integer",
        "required": true,
        "minimum": 1,
        "maximum": 100
      },
      "q": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getOrganizationUserIDs": {
    "path": "/v1/organizations/users/ids",
    "organization": true,
    "retired": false,
    "parameters": {}
  },
  "getScores": {
    "path": "/v1/scores",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getRecoveryScoreDetails": {
    "path": "/v1/scores/recovery/details",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "granularity": {
        "location": "query",
        "type": "string",
        "required": true,
        "values": [
          "day",
          "week",
          "month",
          "year"
        ]
      }
    }
  },
  "getSleepStats": {
    "path": "/v1/sleep",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getDailySleepDetails": {
    "path": "/v1/sleep/details/day",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      }
    }
  },
  "getGranularSleepDetails": {
    "path": "/v1/sleep/details/granular",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "granularity": {
        "location": "query",
        "type": "string",
        "required": true,
        "values": [
          "week",
          "month",
          "year"
        ]
      }
    }
  },
  "getStepDetails": {
    "path": "/v1/step/details",
    "organization": false,
    "retired": false,
    "parameters": {
      "date": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "granularity": {
        "location": "query",
        "type": "string",
        "required": true,
        "values": [
          "day",
          "week",
          "month",
          "year"
        ]
      }
    }
  },
  "getSteps": {
    "path": "/v1/steps",
    "organization": false,
    "retired": false,
    "parameters": {
      "last-timestamp": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "required": true,
        "maximum": 50
      }
    }
  },
  "getTimeseriesActivityNormalized": {
    "path": "/v1/timeseries/activity-normalized",
    "organization": false,
    "retired": true,
    "parameters": {
      "start_timestamp_ms": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "end_timestamp_ms": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "timezone_offset_mins": {
        "location": "query",
        "type": "integer",
        "required": false
      }
    }
  },
  "getTimeseriesBiometricsContinuousMode": {
    "path": "/v1/timeseries/biometrics/cm",
    "organization": false,
    "retired": true,
    "parameters": {
      "start_timestamp_ms": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "end_timestamp_ms": {
        "location": "query",
        "type": "integer",
        "required": true
      },
      "metric_filter": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "heart_rate",
          "hrv",
          "spo2",
          "resp_rate",
          "ibi"
        ]
      }
    }
  },
  "getUser": {
    "path": "/v1/user",
    "organization": false,
    "retired": false,
    "parameters": {}
  }
});

// src/integrations/biostrap/cloud/biostrap.ts
var origin = "https://api.sensorbio.com";
var authOrigin = "https://auth.sensorbio.com";
var day = 864e5;
var encoder = new TextEncoder();
function freeze(v) {
  if (v && typeof v === "object") {
    for (const x of Object.values(v)) freeze(x);
    Object.freeze(v);
  }
}
freeze(biostrapReads);
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError2("protocol");
  return v;
};
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError2("invalid-input");
  return v;
}
function integer(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError2("invalid-input");
  return v;
}
function secret(v) {
  const s = text(v, 16384);
  if (/\s/.test(s)) throw new CloudError2("invalid-input");
  return s;
}
function id(v) {
  const s = text(v, 128);
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new CloudError2("invalid-input");
  return s;
}
function date(v) {
  const s = text(v, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) throw new CloudError2("invalid-input");
  return s;
}
var hex = (v) => Array.from(v, (b) => b.toString(16).padStart(2, "0")).join("");
var hash = async (v) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(v))));
var biostrapReadCapability = "biostrap:read";
function createBiostrapDataClient(options) {
  if (typeof options.request !== "function" || !options.authentication || !["organization-key", "oauth2"].includes(options.authentication.kind) || options.retiredTimeseriesAccess !== void 0 && typeof options.retiredTimeseriesAccess !== "boolean") throw new CloudError2("invalid-input");
  const auth = options.authentication, organization = auth.kind === "organization-key", subject = organization ? auth.userId === void 0 ? void 0 : id(auth.userId) : id(auth.providerUserId), headers = Object.freeze({ authorization: organization ? "APIKey " + secret(auth.apiKey) : "Bearer " + secret(auth.accessToken), accept: "application/json" });
  let proof;
  async function get(path, q = new URLSearchParams()) {
    return sanitizeBiostrapData((await options.request({ url: origin + path + (q.size ? "?" + q : ""), headers, numericMode: "lossless-integers", allowEmptyResponse: true })).data);
  }
  async function identity() {
    if (!subject) throw new CloudError2("forbidden");
    if (!proof) proof = (async () => {
      if (organization) {
        if (typeof options.authorizeMember !== "function") throw new CloudError2("forbidden");
        await options.authorizeMember(subject);
      }
      const raw = await get("/v1/user", organization ? new URLSearchParams({ user_id: subject }) : void 0);
      if (id(object(object(raw).data).id) !== subject) throw new CloudError2("forbidden");
      return raw;
    })();
    return proof;
  }
  async function readRaw(operation, input) {
    if (!Object.hasOwn(biostrapReads, operation)) throw new CloudError2("invalid-input");
    const r = biostrapReads[operation], p = object(input);
    if (Object.keys(p).some((k) => !Object.hasOwn(r.parameters, k))) throw new CloudError2("invalid-input");
    if (r.retired && !options.retiredTimeseriesAccess) throw new CloudError2("forbidden");
    if (r.organization && (!organization || typeof options.authorizeOrganization !== "function")) throw new CloudError2("forbidden");
    if (!r.organization && !subject) throw new CloudError2("forbidden");
    let path = r.path;
    const q = new URLSearchParams();
    for (const [name, v] of Object.entries(r.parameters)) {
      let raw2 = p[name];
      if (raw2 === void 0) {
        if (v.required) throw new CloudError2("invalid-input");
        continue;
      }
      let value;
      if (v.type === "integer") value = String(integer(raw2, v.minimum ?? (name.includes("offset") ? -840 : 0), v.maximum ?? (name.includes("offset") ? 840 : Number.MAX_SAFE_INTEGER)));
      else if (name === "date") value = date(raw2);
      else if (name === "lookupID") value = id(raw2);
      else value = text(raw2, name === "q" ? 256 : 512);
      if (v.values && !v.values.includes(value)) throw new CloudError2("invalid-input");
      if (v.location === "path") path = path.replace("{" + name + "}", encodeURIComponent(value));
      else q.set(name, value);
    }
    if (p.start_timestamp_ms !== void 0) {
      const from = integer(p.start_timestamp_ms, 1), to = integer(p.end_timestamp_ms, 1);
      if (to <= from || to - from > 216e5 || to > integer(options.nowMs ?? Date.now())) throw new CloudError2("invalid-input");
    }
    if (operation === "getDeviceSubscription") {
      const mode = p.lookupID;
      if (mode === "by-activation-code") throw new CloudError2("forbidden");
      if (mode === "by-user-id") {
        if (!subject) throw new CloudError2("forbidden");
        q.set("user_id", subject);
      } else if (mode === "by-client-id") {
        if (text(p.client_subscription_id).length < 6 || p.subscription_purchaser_email !== void 0) throw new CloudError2("invalid-input");
      } else if (mode === "by-email") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(p.subscription_purchaser_email)) || p.client_subscription_id !== void 0) throw new CloudError2("invalid-input");
      } else if (p.client_subscription_id !== void 0 || p.subscription_purchaser_email !== void 0) throw new CloudError2("invalid-input");
    }
    if (r.organization) await options.authorizeOrganization(operation);
    else {
      await identity();
      if (organization) q.set("user_id", subject);
      if (operation === "getMonitoringInfo") {
        if (typeof options.authorizeOrganization !== "function") throw new CloudError2("forbidden");
        await options.authorizeOrganization(operation);
      }
    }
    if (operation === "getUser") return identity();
    const raw = await get(path, q);
    if (raw === null) return null;
    const root = object(raw);
    if (root.data !== void 0 && root.data !== null) {
      for (const row of Array.isArray(root.data) ? root.data : [root.data]) if (row && typeof row === "object" && !Array.isArray(row) && !r.organization && row.user_id !== void 0 && id(row.user_id) !== subject) throw new CloudError2("forbidden");
    }
    if (["getActivities", "getBiometrics", "getSteps"].includes(operation)) {
      if (root.data === void 0 || root.data === null) {
        if (Object.keys(root).some((k) => !["data", "links"].includes(k))) throw new CloudError2("protocol");
      } else if (!Array.isArray(root.data) || root.data.length > Number(p.limit)) throw new CloudError2("protocol");
    }
    if (operation === "getDataDownloadJobStatus" && id(root.job_id) !== id(p.job_id)) throw new CloudError2("protocol");
    if (operation === "getDeviceSubscription" && !String(p.lookupID).startsWith("by-") && id(root.subscription_id) !== p.lookupID) throw new CloudError2("protocol");
    return raw;
  }
  const read = readRaw;
  const user = identity;
  return Object.freeze({
    read,
    identity: user,
    user,
    biometrics: (lastTimestamp, limit = 50) => read("getBiometrics", { "last-timestamp": lastTimestamp, limit }),
    activities: (lastTimestamp, limit = 50) => read("getActivities", { "last-timestamp": lastTimestamp, limit }),
    steps: (lastTimestamp, limit = 50) => read("getSteps", { "last-timestamp": lastTimestamp, limit }),
    devices: () => read("getUserDeviceInfo", {}),
    scores: (date2) => read("getScores", { date: date2 }),
    insights: (date2) => read("getInsights", { date: date2 }),
    monitoring: () => read("getMonitoringInfo", {}),
    sleep: Object.freeze({ sessions: (date2) => read("getSleepStats", { date: date2 }), day: (date2) => read("getDailySleepDetails", { date: date2 }), trend: (date2, granularity) => read("getGranularSleepDetails", { date: date2, granularity }) }),
    calories: (date2, granularity = "day", offsetMinutes) => read("getCalorieDetails", { date: date2, granularity, ...offsetMinutes === void 0 ? {} : { user_timezone_offset_in_mins: offsetMinutes } }),
    stepDetails: (date2, granularity = "day") => read("getStepDetails", { date: date2, granularity }),
    recovery: (date2, granularity = "day") => read("getRecoveryScoreDetails", { date: date2, granularity }),
    timeseries: Object.freeze({ biometrics: (from, to, metric) => read("getTimeseriesBiometricsContinuousMode", { start_timestamp_ms: from, end_timestamp_ms: to, ...metric ? { metric_filter: metric } : {} }), activity: (from, to, offsetMinutes) => read("getTimeseriesActivityNormalized", { start_timestamp_ms: from, end_timestamp_ms: to, ...offsetMinutes === void 0 ? {} : { timezone_offset_mins: offsetMinutes } }) }),
    organization: Object.freeze({ users: (page = 1, items_per_page = 50, q) => read("getOrganizationUsers", { page, items_per_page, ...q === void 0 ? {} : { q } }), userIds: () => read("getOrganizationUserIDs", {}), subscriptions: (page = 1, limit = 50, status) => read("getDeviceSubscriptions", { page, limit, ...status ? { status } : {} }), subscription: (input) => read("getDeviceSubscription", input), jobStatus: (job_id) => read("getDataDownloadJobStatus", { job_id }) })
  });
}
var branchesList = ["profile", "devices", "biometrics", "activities", "steps", "sleep", "sleep-details", "sleep-trends", "scores", "recovery", "calories", "step-details", "insights", "monitoring"];
function calendar(now, zone) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(now);
  } catch {
    throw new CloudError2("invalid-input");
  }
  const p = Object.fromEntries(parts.map((p2) => [p2.type, p2.value])), ymd = date(p.year + "-" + p.month + "-" + p.day), wall = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
  return { date: Date.parse(ymd), offset: Math.round((wall - Math.floor(now / 1e3) * 1e3) / 6e4) };
}
function createBiostrapProvider(options) {
  const providerId = text(options.id ?? "biostrap", 128), auth = options.authentication;
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId) || !auth || !["oauth2", "organization-key"].includes(auth.kind) || auth.kind === "organization-key" && typeof options.authorizeMember !== "function") throw new CloudError2("invalid-input");
  const branches = [...options.metrics ?? ["profile", "devices", "biometrics", "sleep", "scores"]];
  if (!branches.length || new Set(branches).size !== branches.length || branches.some((m) => !branchesList.includes(m)) || branches.includes("monitoring") && typeof options.authorizeOrganization !== "function") throw new CloudError2("invalid-input");
  const needsCalendar = branches.some((m) => !["profile", "devices", "biometrics", "activities", "steps", "monitoring"].includes(m));
  if (needsCalendar && typeof options.calendarTimeZone !== "string" && typeof options.calendarTimeZone !== "function") throw new CloudError2("invalid-input");
  if (typeof options.calendarTimeZone === "string") calendar(Date.now(), options.calendarTimeZone);
  const interval = integer(options.minimumSyncIntervalMs ?? 6 * 36e5, 6e4, 365 * day), fullEvery = integer(options.fullReconciliationMs ?? 30 * day, interval, 365 * day), size = integer(options.pageSize ?? 50, 1, 50), maxPages = integer(options.maxPagesPerCycle ?? 1e4, 1, 1e5), overlap = integer(options.recentOverlapDays ?? 3, 1, 365), start = options.historyStartMs === void 0 ? void 0 : integer(options.historyStartMs, 1, Date.UTC(9998, 0, 1));
  let redirectUri = "", clientId = "", clientSecret = "";
  if (auth.kind === "oauth2") {
    clientId = secret(auth.clientId);
    clientSecret = secret(auth.clientSecret);
    let u;
    try {
      u = new URL(auth.redirectUri);
    } catch {
      throw new CloudError2("invalid-input");
    }
    if (u.username || u.password || u.hash || u.protocol !== "https:" && !(u.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(u.hostname))) throw new CloudError2("invalid-input");
    redirectUri = u.href;
  }
  const config = [providerId, auth.kind, clientId, redirectUri, branches, interval, fullEvery, size, maxPages, overlap, start ?? null, typeof options.calendarTimeZone === "string" ? options.calendarTimeZone : "host-resolver"], tag = hash(JSON.stringify(config)), key = auth.kind === "oauth2" ? crypto.subtle.importKey("raw", encoder.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]) : void 0;
  const message = (c, meta) => encoder.encode(JSON.stringify([config, c.kind, c.accessToken, c.refreshToken ?? null, c.expiresAtMs ?? null, c.scopes, meta]));
  const seal = async (c, meta) => ({ ...c, providerData: { meta, binding: hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, message(c, meta)))) } });
  async function validate(c) {
    if (c.kind !== auth.kind || c.scopes.length !== 1 || c.scopes[0] !== biostrapReadCapability) throw new CloudError2("forbidden");
    secret(c.accessToken);
    if (auth.kind === "organization-key") return null;
    const p = object(c.providerData), meta = object(p.meta), binding = text(p.binding, 64);
    if (!c.refreshToken || !c.expiresAtMs || !/^[a-f0-9]{64}$/.test(binding) || !await crypto.subtle.verify("HMAC", await key, Uint8Array.from(binding.match(/../g), (h) => parseInt(h, 16)), message(c, meta))) throw new CloudError2("forbidden");
    id(meta.user);
    return meta;
  }
  const api = (ctx, meta) => createBiostrapDataClient({ request: ctx.request, authentication: auth.kind === "organization-key" ? { kind: "organization-key", apiKey: ctx.credential.accessToken, userId: id(ctx.target.providerUserId) } : { kind: "oauth2", accessToken: ctx.credential.accessToken, providerUserId: id(meta.user) }, authorizeMember: options.authorizeMember, authorizeOrganization: options.authorizeOrganization, nowMs: ctx.nowMs });
  async function token(ctx, body, previous) {
    let raw;
    try {
      raw = object((await ctx.request({ url: authOrigin + "/token", method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" }, body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...body }).toString() })).data);
    } catch (e) {
      if (e instanceof CloudError2 && e.upstreamStatus === 400) throw new CloudError2("reauthorization-required");
      throw e;
    }
    const access = secret(raw.access_token);
    if (typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer") throw new CloudError2("protocol");
    let expiry = ctx.nowMs + integer(raw.expires_in, 1, 31536e3) * 1e3;
    const chunks = access.split(".");
    if (chunks.length === 3) {
      try {
        const part = chunks[1].replace(/-/g, "+").replace(/_/g, "/"), claims = object(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(part + "=".repeat((4 - part.length % 4) % 4)), (c) => c.charCodeAt(0)))));
        if (claims.exp !== void 0) expiry = integer(claims.exp, 1, Math.floor(Number.MAX_SAFE_INTEGER / 1e3)) * 1e3;
      } catch {
        throw new CloudError2("protocol");
      }
    }
    if (expiry <= ctx.nowMs) throw new CloudError2("protocol");
    const credential = { kind: "oauth2", accessToken: access, refreshToken: raw.refresh_token === void 0 ? previous?.refreshToken : secret(raw.refresh_token), expiresAtMs: expiry, scopes: [biostrapReadCapability] };
    if (!credential.refreshToken) throw new CloudError2("reauthorization-required");
    if (previous) return seal(credential, object(object(previous.providerData).meta));
    const profile = object(object((await ctx.request({ url: origin + "/v1/user", headers: { authorization: "Bearer " + access }, numericMode: "lossless-integers" })).data).data);
    return seal(credential, { user: id(profile.id) });
  }
  const metrics = {};
  for (const m of branches) metrics[m] = { scopes: [biostrapReadCapability], minIntervalMs: interval };
  const record = async (id2, data) => ({ id: id2, revision: await hash(JSON.stringify(data)), data });
  return {
    id: providerId,
    environment: "production",
    origins: [origin, ...auth.kind === "oauth2" ? [authOrigin] : []],
    authKinds: [auth.kind],
    metrics,
    maxConcurrency: 1,
    rate: options.rate ?? { app: [{ limit: 30, windowMs: 6e4 }], minRequestSpacingMs: 500 },
    ...auth.kind === "oauth2" ? { oauth: { authorizationUrl: authOrigin + "/authorize", clientId, redirectUri, scopes: [biostrapReadCapability], omitScopeParameter: true, pkce: { unsupportedReason: "Public Sensor Bio confidential OAuth contract does not document PKCE support; no S256 enforcement is claimed." } }, exchangeCode: async (ctx) => {
      if (ctx.redirectUri !== redirectUri || ctx.verifier !== void 0 || ctx.requestedScopes.length !== 1 || ctx.requestedScopes[0] !== biostrapReadCapability) throw new CloudError2("forbidden");
      return token(ctx, { grant_type: "authorization_code", code: text(ctx.code, 8192), redirect_uri: redirectUri });
    }, refresh: async (ctx) => {
      await validate(ctx.credential);
      return token(ctx, { grant_type: "refresh_token", refresh_token: secret(ctx.credential.refreshToken) }, ctx.credential);
    } } : {},
    async verify(ctx) {
      const meta = await validate(ctx.credential);
      if (ctx.target.environment !== "production" || meta && ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== meta.user) throw new CloudError2("forbidden");
      const profile = object(object(await api(ctx, meta).identity()).data);
      return { providerUserId: id(profile.id), scopes: [biostrapReadCapability] };
    },
    async fetchPage(ctx) {
      const meta = await validate(ctx.credential), user = id(ctx.target.providerUserId), metric = ctx.metric;
      if (ctx.target.environment !== "production" || meta && meta.user !== user || !Object.hasOwn(metrics, metric) || ctx.notification) throw new CloudError2("forbidden");
      const client = api(ctx, meta);
      await client.identity();
      const paginated = ["biometrics", "activities", "steps"].includes(metric), snapshot = ["profile", "devices", "monitoring"].includes(metric);
      const zone = typeof options.calendarTimeZone === "function" ? text(options.calendarTimeZone(user), 128) : options.calendarTimeZone ?? "UTC", local = calendar(ctx.nowMs, zone), today = paginated ? Math.floor(ctx.nowMs / day) * day : local.date;
      let c;
      if (ctx.cursor === null) c = { v: 1, tag: await tag, account: ctx.target.id, user, metric, zone, done: true, full: true, lastFull: 0, anchor: 0, floor: start === void 0 ? Math.max(day, today - 7 * day) : paginated || snapshot ? start : calendar(start, zone).date, root: 0, end: 0, checkpoint: 0, part: 0, cycle: "", pages: 0, fingerprint: null };
      else {
        c = JSON.parse(JSON.stringify(ctx.cursor));
        if (c.v !== 1 || c.tag !== await tag || c.account !== ctx.target.id || c.user !== user || c.metric !== metric || c.zone !== zone || encoder.encode(JSON.stringify(c)).length > 8192 || typeof c.done !== "boolean" || typeof c.full !== "boolean" || typeof c.cycle !== "string" || c.cycle.length > 64 || c.fingerprint !== null && !/^[a-f0-9]{64}$/.test(c.fingerprint)) throw new CloudError2("protocol");
        for (const n of [c.lastFull, c.anchor, c.floor, c.root, c.end, c.checkpoint, c.part, c.pages]) integer(n);
      }
      if (c.done) {
        c.full = !c.anchor || ctx.nowMs - c.lastFull >= fullEvery;
        c.anchor = ctx.nowMs;
        c.root = Math.max(c.floor, Math.floor((c.full ? c.floor : today - overlap * day) / day) * day);
        c.end = paginated ? ctx.nowMs + 1 : today + day;
        c.checkpoint = Math.max(0, c.root - 1);
        c.part = 0;
        c.pages = 0;
        c.fingerprint = null;
        c.cycle = await hash(JSON.stringify([c.tag, user, metric, ctx.nowMs]));
        c.done = false;
      }
      const finish = () => {
        c.done = true;
        if (c.full) c.lastFull = ctx.nowMs;
      }, page = (records2 = []) => ({ records: records2, cursor: c, hasMore: !c.done });
      if (c.root >= c.end && !snapshot) {
        finish();
        return page();
      }
      if (c.pages >= maxPages) throw new CloudError2("capacity");
      let raw;
      if (snapshot) {
        raw = metric === "profile" ? await client.user() : metric === "devices" ? await client.devices() : await client.monitoring();
        if (encoder.encode(JSON.stringify(raw)).length > 512 * 1024) throw new CloudError2("capacity");
        finish();
        return page([await record(metric, { kind: "snapshot", cycle: c.cycle, raw })]);
      }
      const requestedCheckpoint = c.checkpoint, end = Math.min(Math.floor(c.root / day) * day + day, c.end), queryDate = new Date(c.root).toISOString().slice(0, 10);
      let more = false;
      if (paginated) {
        raw = await client[metric](c.checkpoint, size);
        const root = raw === null ? { data: [] } : object(raw), rows = root.data ?? [];
        if (!Array.isArray(rows)) throw new CloudError2("protocol");
        let previous = c.checkpoint;
        const times = rows.map((v) => {
          const ts = integer(object(v).timestamp, 1);
          if (ts <= c.checkpoint || ts < previous) throw new CloudError2("protocol");
          previous = ts;
          return ts;
        });
        const selected = rows.filter((_, i) => times[i] >= c.root && times[i] < end), next = root.links === void 0 || root.links === null ? void 0 : object(root.links).next;
        if (next !== void 0 && next !== null && next !== "") {
          let u;
          try {
            u = new URL(text(next, 8192), origin);
          } catch {
            throw new CloudError2("protocol");
          }
          if (u.origin !== origin || u.pathname !== "/v1/" + metric || u.username || u.password || u.hash || [...u.searchParams.keys()].some((k) => !["last-timestamp", "limit", "user_id"].includes(k)) || [...new Set(u.searchParams.keys())].some((k) => u.searchParams.getAll(k).length !== 1) || u.searchParams.has("user_id") && (auth.kind !== "organization-key" || u.searchParams.get("user_id") !== user) || !/^\d+$/.test(u.searchParams.get("last-timestamp") ?? "") || u.searchParams.has("limit") && Number(u.searchParams.get("limit")) !== size) throw new CloudError2("protocol");
          const checkpoint = Number(u.searchParams.get("last-timestamp"));
          if (!Number.isSafeInteger(checkpoint) || checkpoint <= c.checkpoint) throw new CloudError2("protocol");
          if (!times.length || checkpoint !== times.at(-1)) throw new CloudError2("protocol");
          if (times.filter((t) => t === checkpoint).length > 1 && checkpoint < end) throw new CloudError2("protocol");
          c.checkpoint = checkpoint;
          more = times.at(-1) < end;
        }
        const fingerprint = await hash(JSON.stringify(rows));
        if (rows.length && c.fingerprint === fingerprint) throw new CloudError2("protocol");
        c.fingerprint = fingerprint;
        raw = raw === null ? null : { ...root, data: selected };
      } else if (metric === "sleep") raw = await client.sleep.sessions(queryDate);
      else if (metric === "sleep-details") raw = await client.sleep.day(queryDate);
      else if (metric === "sleep-trends") raw = await client.sleep.trend(queryDate, "week");
      else if (metric === "scores") raw = await client.scores(queryDate);
      else if (metric === "recovery") raw = await client.recovery(queryDate);
      else if (metric === "calories") raw = await client.calories(queryDate, "day", local.offset);
      else if (metric === "step-details") raw = await client.stepDetails(queryDate);
      else raw = await client.insights(queryDate);
      if (encoder.encode(JSON.stringify(raw)).length > 512 * 1024) throw new CloudError2("capacity");
      c.pages++;
      const windowId = await hash(JSON.stringify([c.tag, user, metric, c.root])), records = [await record(windowId + ":" + c.part, { kind: "window-part", windowId, cycle: c.cycle, part: c.part, metric, from: c.root, to: end, clock: paginated ? "UTC milliseconds" : "local calendar dates", zone, ...paginated ? { selection: { requestCheckpoint: requestedCheckpoint, range: "[from,to)", rowsAreWindowSlice: true } } : { date: queryDate }, raw })];
      c.part++;
      if (!more) {
        records.push(await record(windowId + ":manifest", { kind: "window-manifest", windowId, cycle: c.cycle, parts: c.part, metric, from: c.root, to: end, boundaries: paginated ? "[from,to)" : "local date", absence: "uploaded data only; not deletion proof" }));
        c.root = Math.floor(c.root / day) * day + day;
        c.checkpoint = c.root - 1;
        c.part = 0;
        c.fingerprint = null;
        if (c.root >= c.end) finish();
      }
      return page(records);
    }
  };
}
function assembleBiostrapWindows(records) {
  const manifests = [], parts = /* @__PURE__ */ new Map();
  for (const r of records) {
    if (r.deleted || !r.data || typeof r.data !== "object" || Array.isArray(r.data)) continue;
    const d = object(r.data);
    if (d.kind === "window-manifest") manifests.push(d);
    if (d.kind === "window-part") {
      const key = text(d.windowId, 64);
      let m = parts.get(key);
      if (!m) {
        m = /* @__PURE__ */ new Map();
        parts.set(key, m);
      }
      m.set(integer(d.part), d);
    }
  }
  return manifests.map((m) => {
    const active = [];
    for (let i = 0; i < integer(m.parts, 1, 1e5); i++) {
      const p = parts.get(text(m.windowId, 64))?.get(i);
      if (!p || p.cycle !== m.cycle) return { windowId: m.windowId, status: "updating", parts: [] };
      active.push(p);
    }
    return { windowId: m.windowId, status: "complete", metric: m.metric, from: m.from, to: m.to, parts: active };
  });
}
export {
  assembleBiostrapWindows,
  biostrapReadCapability,
  biostrapReads,
  biostrapRedactedKeys,
  createBiostrapDataClient,
  createBiostrapProvider,
  sanitizeBiostrapData
};
