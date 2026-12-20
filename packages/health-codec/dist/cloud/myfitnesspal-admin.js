// src/integrations/myfitnesspal/cloud/myfitnesspal-admin.ts
import { CloudError as CloudError2 } from "./helpers.js";

// src/integrations/myfitnesspal/cloud/myfitnesspal.ts
import { CloudError } from "./helpers.js";
var base = "https://api.myfitnesspal.com/v2";
var encoder = new TextEncoder();
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
}
function id(v) {
  const s = text(v, 128);
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw new CloudError("invalid-input");
  return s;
}
function secret(v) {
  const s = text(v, 16384);
  if (/\s/.test(s)) throw new CloudError("invalid-input");
  return s;
}
function integer(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
  return v;
}
function date(v) {
  const s = text(v, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(s) || !Number.isFinite(Date.parse(s)) || new Date(s).toISOString().slice(0, 10) !== s) throw new CloudError("invalid-input");
  return s;
}
var scopeList = ["diary", "measurements", "private-exercises", "subscriptions"];
var profileFields = ["profiles", "account", "privacy_preferences", "goal_preferences", "location_preferences", "diary_preferences"];
var diaryFields = ["nutritional_contents", "energy", "exercise", "weight_per_set", "distance", "max_speed", "elevation_change"];
var myFitnessPalReads = Object.freeze({ user: "/users/:userId", measurements: "/measurements", measurement: "/measurements/:measurementId", diary: "/diary", entry: "/diary/:entryId", water: "/diary/water", exercise: "/exercises/:exerciseId", subscriptions: "/subscriptions", subscription: "/subscriptions/:subscriptionId" });
function nextToken(link, path, size, initial) {
  if (!link) return;
  const candidates = [...link.matchAll(/<([^>]+)>\s*;\s*rel\s*=\s*"?next"?(?=\s*(?:,|;|$))/g)];
  if (!candidates.length) {
    if (/rel\s*=\s*"?next/.test(link)) throw new CloudError("protocol");
    return;
  }
  if (candidates.length !== 1 || link.length > 16384) throw new CloudError("protocol");
  let u;
  try {
    u = new URL(candidates[0][1]);
  } catch {
    throw new CloudError("protocol");
  }
  if (u.origin !== "https://api.myfitnesspal.com" || u.pathname !== "/v2" + path || u.username || u.password || u.hash) throw new CloudError("protocol");
  const p = u.searchParams;
  for (const k of new Set(p.keys())) {
    if (k === "fields[]") {
      if (JSON.stringify(p.getAll(k)) !== JSON.stringify(initial.getAll(k))) throw new CloudError("protocol");
    } else if (p.getAll(k).length !== 1 || !["page_token", "max_items"].includes(k) && p.get(k) !== initial.get(k) || !["page_token", "max_items"].includes(k) && !initial.has(k)) throw new CloudError("protocol");
  }
  if (p.has("max_items") && p.get("max_items") !== String(size)) throw new CloudError("protocol");
  return text(p.get("page_token"), 4096);
}
function createMyFitnessPalDataClient(options) {
  const clientId = secret(options.clientId), user = id(options.providerUserId), accessToken = secret(options.accessToken), scopes = [...options.scopes];
  if (typeof options.request !== "function" || scopes.some((s) => !scopeList.includes(s)) || new Set(scopes).size !== scopes.length) throw new CloudError("invalid-input");
  const headers = Object.freeze({ authorization: "Bearer " + accessToken, "mfp-client-id": clientId, "mfp-user-id": user, accept: "application/json" });
  async function get(path, q = new URLSearchParams(), scope, size, expectedQuery = q) {
    if (scope && !scopes.includes(scope)) throw new CloudError("forbidden");
    const response = await options.request({ url: base + path + (q.size ? "?" + q : ""), headers, numericMode: "lossless-integers" }), root = object(response.data);
    let rows;
    if (path === "/diary/water") {
      if (date(root.date) !== q.get("date")) throw new CloudError("protocol");
      if (root.cups === void 0 && root.milliliters === void 0) throw new CloudError("protocol");
      rows = [root];
    } else if (size !== void 0) {
      if (!Array.isArray(root.items) || root.items.length > size) throw new CloudError("protocol");
      rows = root.items;
    } else if (root.item !== void 0) {
      rows = [root.item];
    } else if (path.startsWith("/diary/") && Array.isArray(root.items)) {
      rows = root.items;
    } else throw new CloudError("protocol");
    for (const value of rows) {
      const row = object(value);
      if (row.user_id !== void 0 && id(row.user_id) !== user || row.client_id !== void 0 && text(row.client_id) !== clientId) throw new CloudError("forbidden");
    }
    const token = nextToken(response.headers.link, path, size ?? 100, expectedQuery);
    if (size === void 0 && token) throw new CloudError("protocol");
    return { raw: root, ...token ? { nextPageToken: token } : {} };
  }
  async function exact(path, expected, q = new URLSearchParams(), scope) {
    const p = await get(path, q, scope), root = object(p.raw), rows = root.item !== void 0 ? [root.item] : root.items;
    if (!Array.isArray(rows) || rows.length !== 1 || id(object(rows[0]).id) !== expected) throw new CloudError("protocol");
    return p.raw;
  }
  function collection(path, input, scope, types, fields = []) {
    const d = date(input.date), size = integer(input.maxItems ?? 100, 1, 100), q = new URLSearchParams();
    q.set("entry_date", d);
    if (types?.length) q.set("types", types.join(","));
    for (const f of fields) q.append("fields[]", f);
    q.set("max_items", String(size));
    const requestQuery = input.pageToken === void 0 ? q : new URLSearchParams({ page_token: text(input.pageToken, 4096), max_items: String(size) });
    return get(path, requestQuery, scope, size, q);
  }
  return Object.freeze({
    user: () => {
      const q = new URLSearchParams();
      for (const f of profileFields) q.append("fields[]", f);
      return exact("/users/" + user, user, q);
    },
    measurements: async (p) => collection("/measurements", p, "measurements"),
    measurement: async (measurementId) => exact("/measurements/" + id(measurementId), id(measurementId), void 0, "measurements"),
    diary: async (p) => collection("/diary", p, "diary", ["diary_meal", "exercise", "steps", "steps_aggregate"], diaryFields),
    entry: async (entryId) => {
      const q = new URLSearchParams();
      for (const f of diaryFields) q.append("fields[]", f);
      return exact("/diary/" + id(entryId), id(entryId), q, "diary");
    },
    water: async (d) => get("/diary/water", new URLSearchParams({ date: date(d), user_id: user }), "diary").then((p) => p.raw),
    exercise: async (exerciseId, version) => exact("/exercises/" + id(exerciseId), id(exerciseId), version === void 0 ? void 0 : new URLSearchParams({ version: id(version) }), "private-exercises"),
    subscriptions: async (p = {}) => {
      const q = new URLSearchParams({ max_items: String(integer(p.maxItems ?? 100, 1, 100)) });
      if (p.pageToken !== void 0) q.set("page_token", text(p.pageToken, 4096));
      return get("/subscriptions", q, "subscriptions", Number(q.get("max_items")));
    },
    subscription: async (subscriptionId) => exact("/subscriptions/" + id(subscriptionId), id(subscriptionId), void 0, "subscriptions")
  });
}

// src/integrations/myfitnesspal/cloud/myfitnesspal-admin.ts
var origin = "https://api.myfitnesspal.com";
var base2 = origin + "/v2";
function secret2(v) {
  if (typeof v !== "string" || !v.length || v.length > 16384 || /[\s\x00-\x1f\x7f]/.test(v)) throw new CloudError2("invalid-input");
  return v;
}
function object2(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError2("protocol");
  return v;
}
var id2 = (v) => {
  const s = secret2(v);
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(s)) throw new CloudError2("invalid-input");
  return s;
};
function createMyFitnessPalAdminClient(options) {
  const user = id2(options.providerUserId), clientId = secret2(options.clientId), clientSecret = secret2(options.clientSecret), accessToken = secret2(options.accessToken), data = createMyFitnessPalDataClient(options);
  if (typeof options.authorize !== "function" || clientId.includes(":")) throw new CloudError2("invalid-input");
  const headers = { authorization: "Bearer " + accessToken, "mfp-client-id": clientId, "mfp-user-id": user, accept: "application/json" };
  async function allow(operation, subscriptionId) {
    await options.authorize(Object.freeze({ operation, providerUserId: user, ...subscriptionId ? { subscriptionId } : {} }));
  }
  return Object.freeze({
    async revokeToken(hint = "access_token") {
      const token = hint === "refresh_token" ? secret2(options.refreshToken) : accessToken;
      if (!["access_token", "refresh_token"].includes(hint)) throw new CloudError2("invalid-input");
      await allow("revoke-token");
      const basic = btoa(Array.from(new TextEncoder().encode(clientId + ":" + clientSecret), (b) => String.fromCharCode(b)).join(""));
      const raw = object2((await options.request({ url: base2 + "/oauth2/revoke", method: "POST", headers: { authorization: "Basic " + basic, "content-type": "application/x-www-form-urlencoded", accept: "application/json" }, body: new URLSearchParams({ token, token_type_hint: hint }).toString() })).data);
      if (Object.keys(raw).length) throw new CloudError2("protocol");
    },
    async createSubscriptions() {
      if (!options.scopes.includes("subscriptions")) throw new CloudError2("forbidden");
      await allow("create-subscriptions");
      const raw = object2((await options.request({ url: base2 + "/subscriptions", method: "POST", headers, numericMode: "lossless-integers" })).data);
      if (!Array.isArray(raw.items)) throw new CloudError2("protocol");
      for (const row of raw.items) {
        const r = object2(row);
        if (id2(r.user_id) !== user || secret2(r.client_id) !== clientId) throw new CloudError2("forbidden");
      }
      return raw;
    },
    async deleteSubscription(subscriptionId) {
      const key = id2(subscriptionId);
      await allow("delete-subscription", key);
      const raw = await data.subscription(key);
      if (raw.item.user_id !== user || raw.item.client_id !== clientId) throw new CloudError2("forbidden");
      await options.request({ url: base2 + "/subscriptions/" + key, method: "DELETE", headers, allowEmptyResponse: true });
    }
  });
}
function parseMyFitnessPalNotifications(input, options = {}) {
  const maxBytes = options.maxBytes ?? 65536, maxItems = options.maxItems ?? 100;
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 1048576 || !Number.isSafeInteger(maxItems) || maxItems < 1 || maxItems > 1e3 || !(input instanceof Uint8Array) || input.length > maxBytes || typeof SharedArrayBuffer !== "undefined" && input.buffer instanceof SharedArrayBuffer) throw new CloudError2("invalid-input");
  let rows;
  try {
    rows = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(input)));
  } catch {
    throw new CloudError2("protocol");
  }
  if (!Array.isArray(rows) || rows.length > maxItems) throw new CloudError2("protocol");
  return rows.map((v) => {
    const row = object2(v), user = id2(row.user_id), type = secret2(row.item_type);
    if (!["measurements", "diary_exercise", "diary_meal", "user_info"].includes(type)) throw new CloudError2("protocol");
    let u;
    try {
      u = new URL(secret2(row.item_url));
    } catch {
      throw new CloudError2("protocol");
    }
    if (u.origin !== origin || u.username || u.password || u.hash) throw new CloudError2("protocol");
    const query = /* @__PURE__ */ Object.create(null);
    for (const [k, v2] of u.searchParams) {
      if (!["types", "entry_date"].includes(k) || Object.hasOwn(query, k) || v2.length > 128) throw new CloudError2("protocol");
      query[k] = v2;
    }
    const expected = type === "user_info" ? "/v2/users/" + user : type === "measurements" ? "/v2/measurements/" : "/v2/diary/";
    if (type === "user_info") {
      if (u.pathname !== expected || u.search) throw new CloudError2("protocol");
    } else if (type === "diary_meal" && u.pathname === "/v2/diary") {
      if (query.types !== "diary_meal" || !/^\d{4}-\d\d-\d\d$/.test(query.entry_date ?? "") || !Number.isFinite(Date.parse(query.entry_date)) || new Date(query.entry_date).toISOString().slice(0, 10) !== query.entry_date) throw new CloudError2("protocol");
    } else if (!u.pathname.startsWith(expected) || !/^[A-Za-z0-9_-]{1,128}$/.test(u.pathname.slice(expected.length)) || u.search) throw new CloudError2("protocol");
    return Object.freeze({ verified: false, providerUserId: user, itemType: type, path: u.pathname, query: Object.freeze(query), raw: row });
  });
}
export {
  createMyFitnessPalAdminClient,
  parseMyFitnessPalNotifications
};
