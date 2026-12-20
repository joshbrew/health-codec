// src/integrations/omron/cloud/client.ts
import { CloudError } from "./helpers.js";
var metrics = ["bloodpressure", "activity", "weight"];
var fields = { bloodpressure: "bloodPressure", activity: "activity", weight: "weight" };
var object = (x) => {
  if (!x || typeof x !== "object" || Array.isArray(x)) throw new CloudError("protocol");
  return x;
};
var text = (x, max = 512) => {
  if (typeof x !== "string" || !x || x.length > max || /[\x00-\x1f\x7f]/.test(x)) throw new CloudError("invalid-input");
  return x;
};
var secret = (x) => {
  const s = text(x, 32768);
  if (/\s/.test(s)) throw new CloudError("invalid-input");
  return s;
};
var bound = (x, min, max) => {
  if (!Number.isSafeInteger(x) || x < min || x > max) throw new CloudError("invalid-input");
  return x;
};
function key(x) {
  if (x === null || x === void 0) return null;
  if (typeof x === "number") return bound(x, 0, Number.MAX_SAFE_INTEGER);
  if (typeof x === "string" && /^(0|[1-9][0-9]{0,127})$/.test(x)) return x;
  throw new CloudError("protocol");
}
function omronUsEndpoints(environment) {
  if (environment !== "sandbox" && environment !== "production") throw new CloudError("invalid-input");
  const prefix = environment === "sandbox" ? "stg" : "prd", api = `https://${prefix}-oauth.ohiomron.com/${prefix}`, website = `https://${prefix}-oauth-website.ohiomron.com`;
  return Object.freeze({ authorization: website + "/connect/authorize", token: api + "/connect/token", measurements: api + "/api/measurement", revocation: api + "/connect/revocation" });
}
function query(input) {
  if (!input || !metrics.includes(input.type) || Object.keys(input).some((k) => !["type", "since", "limit", "sortOrder", "includeHourlyActivity", "paginationKey"].includes(k))) throw new CloudError("invalid-input");
  const q = { ...input, limit: bound(input.limit ?? 100, 1, 1e3), sortOrder: input.sortOrder ?? "asc" };
  if (!["asc", "desc"].includes(q.sortOrder) || q.includeHourlyActivity !== void 0 && typeof q.includeHourlyActivity !== "boolean") throw new CloudError("invalid-input");
  if (q.includeHourlyActivity !== void 0 && q.type !== "activity") throw new CloudError("invalid-input");
  if (q.since !== void 0) {
    if (typeof q.since !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(q.since)) throw new CloudError("invalid-input");
    const d = /* @__PURE__ */ new Date(q.since + "T00:00:00Z");
    if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== q.since) throw new CloudError("invalid-input");
  }
  return { ...q, paginationKey: key(q.paginationKey) };
}
function numeric(x) {
  return typeof x === "number" ? Number.isFinite(x) : typeof x === "string" && x.length <= 128 && /^-?[0-9]+(?:\.[0-9]+)?$/.test(x);
}
function createOmronUsDataClient(options) {
  const urls = omronUsEndpoints(options.environment), request = options.request, authorize = options.authorizeRead, subject = text(options.providerUserId), token = secret(options.accessToken);
  if (typeof request !== "function" || typeof authorize !== "function") throw new CloudError("invalid-input");
  async function measurements(input) {
    const q = query(input);
    await authorize(Object.freeze({ providerUserId: subject, type: q.type }));
    const body = new URLSearchParams({ type: q.type, limit: String(q.limit), sortOrder: q.sortOrder });
    if (q.since !== void 0) body.set("since", q.since);
    if (q.includeHourlyActivity !== void 0) body.set("includeHourlyActivity", String(q.includeHourlyActivity));
    if (q.paginationKey !== null) body.set(q.type + "PaginationKey", String(q.paginationKey));
    const response = await request({ url: urls.measurements, method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/x-www-form-urlencoded" }, body: body.toString(), numericMode: "lossless-integers" }), raw = object(response.data);
    if (raw.status !== 0) throw new CloudError("provider-error");
    const result = object(raw.result), value = result[fields[q.type]], rows = value === void 0 ? [] : value;
    if (!Array.isArray(rows)) throw new CloudError("protocol");
    if (rows.length > q.limit) throw new CloudError("capacity");
    for (const metric of metrics) if (metric !== q.type && Array.isArray(result[fields[metric]]) && result[fields[metric]].length) throw new CloudError("protocol");
    for (const item of rows) {
      const row = object(item);
      if (key(row.id) === null) throw new CloudError("protocol");
      if (q.type === "bloodpressure" && (!numeric(row.systolic) || !numeric(row.diastolic) || !numeric(row.pulse) || row.possibleAfib !== void 0 && typeof row.possibleAfib !== "boolean")) throw new CloudError("protocol");
      if (q.type === "weight" && !numeric(row.weight)) throw new CloudError("protocol");
      if (q.type === "activity" && row.hourlyActivityData !== void 0 && (!Array.isArray(row.hourlyActivityData) || row.hourlyActivityData.length > 24)) throw new CloudError("protocol");
    }
    const pagination = result.paginationKey === void 0 ? {} : object(result.paginationKey), nextKey = key(pagination[q.type + "PaginationKey"]);
    if (result.truncated !== void 0 && typeof result.truncated !== "boolean") throw new CloudError("protocol");
    if (result.truncated === true && nextKey === null) throw new CloudError("protocol");
    return { providerUserId: subject, type: q.type, records: rows, nextKey, raw: response.data };
  }
  return Object.freeze({
    measurements,
    /** Bounded explicit page walk. Follows only scalar same-type keys,stops on empty page/key absence,rejects repeated keys. */
    async *pages(input, options2 = {}) {
      const q = query(input), max = bound(options2.maxPages ?? 100, 1, 1e3), seen = /* @__PURE__ */ new Set();
      if (q.paginationKey !== null) seen.add(String(q.paginationKey));
      let next = q.paginationKey;
      for (let n = 0; n < max; n++) {
        const page = await measurements({ ...q, paginationKey: next });
        if (page.records.length && page.nextKey !== null && seen.has(String(page.nextKey))) throw new CloudError("protocol");
        yield page;
        if (!page.records.length || page.nextKey === null) return;
        next = page.nextKey;
        seen.add(String(next));
      }
      throw new CloudError("capacity");
    }
  });
}
function createOmronUsOAuth(options) {
  const urls = omronUsEndpoints(options.environment), clientId = secret(options.clientId), clientSecret = secret(options.clientSecret), redirect = text(options.redirectUri, 2048), request = options.request;
  if (typeof request !== "function") throw new CloudError("invalid-input");
  let u;
  try {
    u = new URL(redirect);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (u.protocol !== "https:" || u.username || u.password || u.hash) throw new CloudError("invalid-input");
  const tokenUrl = urls.token;
  const scopes = (input) => {
    if (!Array.isArray(input) || !input.length || input.length > 5 || input.some((s) => ![...metrics, "openid", "offline_access"].includes(s))) throw new CloudError("invalid-input");
    return [...new Set(input)].join(" ");
  };
  async function grant(values) {
    const data = (await request({ url: tokenUrl, method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ ...values, client_id: clientId, client_secret: clientSecret, redirect_uri: redirect }).toString() })).data, r = object(data);
    if (r.success === false) throw new CloudError("unauthorized");
    secret(r.access_token);
    secret(r.refresh_token);
    if (r.expiresIn !== void 0) bound(r.expiresIn, 1, 31536e4);
    if (r.expires_in !== void 0) bound(r.expires_in, 1, 31536e4);
    if (r.expiresIn !== void 0 && r.expires_in !== void 0 && r.expiresIn !== r.expires_in) throw new CloudError("protocol");
    if (r.tokenType !== void 0 && r.tokenType !== "Bearer" || r.token_type !== void 0 && r.token_type !== "Bearer") throw new CloudError("protocol");
    return data;
  }
  return Object.freeze({
    authorizationUrl(input) {
      const url = new URL(urls.authorization);
      url.search = new URLSearchParams({ client_id: clientId, response_type: "code", redirect_uri: redirect, scope: scopes(input.scopes), state: secret(input.state), ...input.nonce === void 0 ? {} : { nonce: secret(input.nonce) } }).toString();
      return url.href;
    },
    exchangeCode: (input) => grant({ grant_type: "authorization_code", code: secret(input.code), scope: scopes(input.scopes) }),
    refresh: (refreshToken) => grant({ grant_type: "refresh_token", refresh_token: secret(refreshToken) }),
    /** Explicit remote consent revocation. Provider notes existing access tokens may outlive refresh-token revocation. */
    async revoke(refreshToken) {
      return (await request({ url: urls.revocation, method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, token: secret(refreshToken), token_type_hint: "refresh_token" }).toString(), allowEmptyResponse: true })).data;
    }
  });
}
function parseOmronUsNotification(value) {
  const v = object(value), id = text(v.id);
  if (!metrics.includes(v.type) || !(typeof v.timestamp === "number" && Number.isSafeInteger(v.timestamp) && v.timestamp >= 0 || typeof v.timestamp === "string" && v.timestamp.length <= 128 && Number.isFinite(Date.parse(v.timestamp)))) throw new CloudError("protocol");
  return { id, timestamp: v.timestamp, type: v.type };
}
export {
  createOmronUsDataClient,
  createOmronUsOAuth,
  omronUsEndpoints,
  parseOmronUsNotification
};
